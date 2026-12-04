import { randomUUID } from 'node:crypto';
import { Op, type Order } from 'sequelize';
import { ApiError } from '../lib/api-error';
import { AdminAppointment, AdminOrder } from '../models/admin-operations';
import { CatalogBranch, CatalogCategory, CatalogProduct } from '../models/admin-catalog';
import { database } from '../config/database';
import type { orderRequestSchema, appointmentRequestSchema } from '../validators/storefront';
import type { z } from 'zod';
import { mapProduct } from './admin-catalog-service';

type StorefrontQuery = {
  q: string;
  category?: string;
  shape?: 'round' | 'square' | 'titanium' | 'aviator';
  sort: 'newest' | 'price-asc' | 'price-desc';
  page: number;
  limit: number;
};

function pageResult<T>(items: T[], total: number, page: number, limit: number) {
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

async function addCategoryNames<T extends { category: string }>(products: T[]) {
  const categoryIds = [...new Set(products.map((product) => product.category))];
  const categories = await CatalogCategory.findAll({
    where: { id: { [Op.in]: categoryIds } },
    attributes: ['id', 'name'],
  });
  const names = new Map(categories.map((category) => [category.id, category.name]));
  return products.map((product) => ({
    ...product,
    categoryName: names.get(product.category) ?? product.category,
  }));
}

function mapStorefrontListProduct(product: CatalogProduct) {
  const mapped = mapProduct(product);
  return {
    ...mapped,
    images: mapped.image ? [mapped.image] : [],
    tryOnImage: undefined,
  };
}

export async function listStorefrontProducts(query: StorefrontQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.shape) where.shapeCategory = query.shape;
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { name: { [Op.like]: search } },
      { code: { [Op.like]: search } },
      { material: { [Op.like]: search } },
      { colorway: { [Op.like]: search } },
      { shape: { [Op.like]: search } },
    ];
  }
  const activeCategories = await CatalogCategory.findAll({
    where: { isActive: true },
    attributes: ['id'],
  });
  const activeCategoryIds = activeCategories.map((category) => category.id);
  if (query.category && !activeCategoryIds.includes(query.category)) {
    return pageResult([], 0, query.page, query.limit);
  }
  where.categoryId = query.category ?? { [Op.in]: activeCategoryIds };
  let order: Order = [['createdAt', 'DESC']];
  if (query.sort === 'price-asc') {
    order = [['price', 'ASC']];
  } else if (query.sort === 'price-desc') {
    order = [['price', 'DESC']];
  }
  const { rows, count } = await CatalogProduct.findAndCountAll({
    where,
    order,
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  const items = await addCategoryNames(rows.map(mapStorefrontListProduct));
  return pageResult(items, count, query.page, query.limit);
}

export async function getStorefrontProduct(id: string) {
  const product = await CatalogProduct.findByPk(id);
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  const category = await CatalogCategory.findByPk(product.categoryId);
  if (!category?.isActive) throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return { ...mapProduct(product), categoryName: category.name };
}

export async function listStorefrontCategories() {
  const categories = await CatalogCategory.findAll({
    where: { isActive: true },
    order: [['name', 'ASC']],
  });
  return Promise.all(
    categories.map(async (category) => ({
      ...category.toJSON(),
      productCount: await CatalogProduct.count({ where: { categoryId: category.id } }),
    })),
  );
}

export async function listStorefrontBranches() {
  return CatalogBranch.findAll({
    where: { isActive: true },
    order: [['name', 'ASC']],
  });
}

type AppointmentInput = z.infer<typeof appointmentRequestSchema>;

const appointmentServiceMap: Record<
  AppointmentInput['service'],
  'Computerized Eye Exam' | 'Frame Fitting & Styling' | 'Lens Replacement Consultation'
> = {
  'Comprehensive Eye Exam (45 min)': 'Computerized Eye Exam',
  'Bespoke Frame Styling (30 min)': 'Frame Fitting & Styling',
  'Lens Glazing & Fitting (20 min)': 'Lens Replacement Consultation',
};

function todayInLahore() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get('year')}-${values.get('month')}-${values.get('day')}`;
}

export async function createStorefrontAppointment(input: AppointmentInput) {
  if (input.preferredDate < todayInLahore()) {
    throw new ApiError(400, 'PAST_APPOINTMENT_DATE', 'Appointment date cannot be in the past');
  }
  const branch = await CatalogBranch.findOne({
    where: { id: input.branchId, isActive: true },
  });
  if (!branch) throw new ApiError(400, 'INVALID_BRANCH', 'Selected branch is unavailable');
  const appointment = await AdminAppointment.create({
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    branch: branch.name,
    service: appointmentServiceMap[input.service],
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    status: 'Pending',
    notes: input.notes,
  });
  return appointment;
}

type OrderInput = z.infer<typeof orderRequestSchema>;

const lensPrices: Record<OrderInput['items'][number]['lensType'], number> = {
  Standard: 0,
  'Blue Light Blocking': 1500,
  Polarized: 2500,
};

export async function createStorefrontOrder(input: OrderInput) {
  return database.transaction(async (transaction) => {
    const productIds = [...new Set(input.items.map((item) => item.productId))];
    const products = await CatalogProduct.findAll({
      where: { id: { [Op.in]: productIds } },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const productById = new Map(products.map((product) => [product.id, product]));
    const activeCategoryIds = new Set(
      (
        await CatalogCategory.findAll({
          where: {
            id: { [Op.in]: products.map((product) => product.categoryId) },
            isActive: true,
          },
          attributes: ['id'],
          transaction,
        })
      ).map((category) => category.id),
    );
    if (
      products.length !== productIds.length ||
      products.some((product) => !activeCategoryIds.has(product.categoryId))
    ) {
      throw new ApiError(400, 'INVALID_CART', 'One or more selected products are unavailable');
    }

    const items = input.items.map((item) => {
      const product = productById.get(item.productId);
      if (!product)
        throw new ApiError(400, 'INVALID_CART', 'One or more selected products are unavailable');
      const images = product.images ?? [];
      const lensPrice = lensPrices[item.lensType];
      const itemTotal = (product.price + lensPrice) * item.quantity;
      return {
        productId: product.id,
        productName: product.name,
        productCode: product.code,
        productImage: images[0] ?? '',
        colorway: product.colorway,
        lensType: item.lensType,
        lensPrice,
        framePrice: product.price,
        quantity: item.quantity,
        itemTotal,
      };
    });
    const subtotal = items.reduce((total, item) => total + item.itemTotal, 0);
    if (!Number.isSafeInteger(subtotal)) {
      throw new ApiError(400, 'ORDER_TOTAL_INVALID', 'Order total is outside the supported range');
    }
    const shippingFee = subtotal >= 5000 ? 0 : 250;
    const order = await AdminOrder.create(
      {
        orderNumber: `MO-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
        city: input.city,
        province: input.province,
        paymentMethod: 'COD',
        status: 'Pending',
        items,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        notes: input.notes,
      },
      { transaction },
    );
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      total: order.total,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt.toISOString(),
    };
  });
}

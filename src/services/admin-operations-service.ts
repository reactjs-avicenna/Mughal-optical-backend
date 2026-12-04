import { QueryTypes, Op } from 'sequelize';
import { ApiError } from '../lib/api-error';
import { AdminAppointment, AdminOrder } from '../models/admin-operations';
import { CatalogProduct } from '../models/admin-catalog';
import { database } from '../config/database';

type ListQuery = {
  q: string;
  page: number;
  limit: number;
  status: string;
  branch?: string;
};

function pageResult<T>(items: T[], total: number, page: number, limit: number) {
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function listOrders(query: ListQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.status !== 'all') where.status = query.status;
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { orderNumber: { [Op.like]: search } },
      { customerName: { [Op.like]: search } },
      { customerEmail: { [Op.like]: search } },
      { customerPhone: { [Op.like]: search } },
      { city: { [Op.like]: search } },
    ];
  }
  const { rows, count } = await AdminOrder.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  return pageResult(rows, count, query.page, query.limit);
}

export async function getOrder(id: string) {
  const order = await AdminOrder.findByPk(id);
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found');
  return order;
}

export async function updateOrderStatus(
  id: string,
  status: 'Pending' | 'Confirmed' | 'Dispatched' | 'Delivered' | 'Cancelled',
) {
  const order = await getOrder(id);
  await order.update({ status });
  return order;
}

export async function listAppointments(query: ListQuery) {
  const where: Record<PropertyKey, unknown> = {};
  if (query.status !== 'all') where.status = query.status;
  if (query.branch) where.branch = query.branch;
  if (query.q) {
    const search = `%${query.q}%`;
    where[Op.or] = [
      { customerName: { [Op.like]: search } },
      { customerPhone: { [Op.like]: search } },
      { service: { [Op.like]: search } },
      { branch: { [Op.like]: search } },
    ];
  }
  const { rows, count } = await AdminAppointment.findAndCountAll({
    where,
    order: [
      ['preferredDate', 'ASC'],
      ['preferredTime', 'ASC'],
    ],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  });
  return pageResult(rows, count, query.page, query.limit);
}

export async function getAppointment(id: string) {
  const appointment = await AdminAppointment.findByPk(id);
  if (!appointment) {
    throw new ApiError(404, 'APPOINTMENT_NOT_FOUND', 'Appointment not found');
  }
  return appointment;
}

export async function updateAppointmentStatus(
  id: string,
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled',
) {
  const appointment = await getAppointment(id);
  await appointment.update({ status });
  return appointment;
}

interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
}

export async function listCustomers(query: ListQuery) {
  const where = query.q
    ? 'WHERE customer_name LIKE :search OR customer_phone LIKE :search OR customer_email LIKE :search OR city LIKE :search'
    : '';
  const replacements = {
    search: `%${query.q}%`,
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  };
  const [items, totals] = await Promise.all([
    database.query<CustomerSummary>(
      `SELECT customer_phone AS id,
              MIN(customer_name) AS name,
              customer_phone AS phone,
              MIN(customer_email) AS email,
              MIN(city) AS city,
              COUNT(*) AS totalOrders,
              SUM(total) AS totalSpent,
              MAX(created_at) AS lastOrderDate
       FROM admin_orders
       ${where}
       GROUP BY customer_phone
       ORDER BY MAX(created_at) DESC
       LIMIT :limit OFFSET :offset`,
      { replacements, type: QueryTypes.SELECT },
    ),
    database.query<{ total: number }>(
      `SELECT COUNT(DISTINCT customer_phone) AS total FROM admin_orders ${where}`,
      { replacements, type: QueryTypes.SELECT },
    ),
  ]);
  return pageResult(
    items.map((item) => ({
      ...item,
      totalOrders: Number(item.totalOrders),
      totalSpent: Number(item.totalSpent),
      lastOrderDate: new Date(item.lastOrderDate).toISOString(),
    })),
    Number(totals[0]?.total ?? 0),
    query.page,
    query.limit,
  );
}

export async function getCustomer(phone: string) {
  const rows = await database.query<CustomerSummary>(
    `SELECT customer_phone AS id,
            MIN(customer_name) AS name,
            customer_phone AS phone,
            MIN(customer_email) AS email,
            MIN(city) AS city,
            COUNT(*) AS totalOrders,
            SUM(total) AS totalSpent,
            MAX(created_at) AS lastOrderDate
     FROM admin_orders
     WHERE customer_phone = :phone
     GROUP BY customer_phone
     LIMIT 1`,
    { replacements: { phone }, type: QueryTypes.SELECT },
  );
  const customer = rows[0];
  if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  return {
    ...customer,
    totalOrders: Number(customer.totalOrders),
    totalSpent: Number(customer.totalSpent),
    lastOrderDate: new Date(customer.lastOrderDate).toISOString(),
  };
}

export async function getDashboardSummary() {
  const today = new Date().toISOString().slice(0, 10);
  const [
    orderCount,
    pendingOrderCount,
    confirmedOrderCount,
    dispatchedOrderCount,
    revenue,
    appointmentCount,
    pendingAppointmentCount,
    upcomingAppointmentCount,
    productCount,
    customerCount,
    recentOrders,
    upcomingAppointments,
  ] = await Promise.all([
    AdminOrder.count(),
    AdminOrder.count({ where: { status: 'Pending' } }),
    AdminOrder.count({ where: { status: 'Confirmed' } }),
    AdminOrder.count({ where: { status: 'Dispatched' } }),
    AdminOrder.sum('total', { where: { status: { [Op.ne]: 'Cancelled' } } }),
    AdminAppointment.count(),
    AdminAppointment.count({ where: { status: 'Pending' } }),
    AdminAppointment.count({
      where: {
        preferredDate: { [Op.gte]: today },
        status: { [Op.notIn]: ['Cancelled', 'Completed'] },
      },
    }),
    CatalogProduct.count(),
    AdminOrder.count({ distinct: true, col: 'customer_phone' }),
    AdminOrder.findAll({ order: [['createdAt', 'DESC']], limit: 4 }),
    AdminAppointment.findAll({
      where: {
        preferredDate: { [Op.gte]: today },
        status: { [Op.notIn]: ['Cancelled', 'Completed'] },
      },
      order: [
        ['preferredDate', 'ASC'],
        ['preferredTime', 'ASC'],
      ],
      limit: 3,
    }),
  ]);

  return {
    metrics: {
      totalOrders: orderCount,
      pendingOrders: pendingOrderCount,
      confirmedOrders: confirmedOrderCount,
      dispatchedOrders: dispatchedOrderCount,
      revenue: Number(revenue ?? 0),
      totalAppointments: appointmentCount,
      pendingAppointments: pendingAppointmentCount,
      upcomingAppointments: upcomingAppointmentCount,
      products: productCount,
      customers: customerCount,
    },
    recentOrders,
    upcomingAppointments,
  };
}

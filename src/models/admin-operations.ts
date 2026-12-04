import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { database } from '../config/database';

export type AdminOrderStatus = 'Pending' | 'Confirmed' | 'Dispatched' | 'Delivered' | 'Cancelled';

export interface AdminOrderItem {
  productId: string;
  productName: string;
  productCode: string;
  productImage: string;
  colorway: string;
  lensType: string;
  lensPrice: number;
  framePrice: number;
  quantity: number;
  itemTotal: number;
}

export class AdminOrder extends Model<
  InferAttributes<AdminOrder>,
  InferCreationAttributes<AdminOrder>
> {
  declare id: CreationOptional<string>;
  declare orderNumber: string;
  declare customerName: string;
  declare customerPhone: string;
  declare customerEmail: string;
  declare shippingAddress: string;
  declare city: string;
  declare province: string;
  declare paymentMethod: 'COD' | 'Bank Transfer';
  declare status: AdminOrderStatus;
  declare items: AdminOrderItem[];
  declare subtotal: number;
  declare shippingFee: number;
  declare total: number;
  declare notes: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AdminOrder.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    orderNumber: {
      type: DataTypes.STRING(40),
      allowNull: false,
      unique: true,
      field: 'order_number',
    },
    customerName: { type: DataTypes.STRING(120), allowNull: false, field: 'customer_name' },
    customerEmail: {
      type: DataTypes.STRING(254),
      allowNull: false,
      defaultValue: '',
      field: 'customer_email',
    },
    customerPhone: { type: DataTypes.STRING(40), allowNull: false, field: 'customer_phone' },
    shippingAddress: {
      type: DataTypes.STRING(500),
      allowNull: false,
      field: 'shipping_address',
    },
    city: { type: DataTypes.STRING(100), allowNull: false },
    province: { type: DataTypes.STRING(100), allowNull: false },
    paymentMethod: {
      type: DataTypes.ENUM('COD', 'Bank Transfer'),
      allowNull: false,
      field: 'payment_method',
    },
    status: {
      type: DataTypes.ENUM('Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'),
      allowNull: false,
      defaultValue: 'Pending',
    },
    items: { type: DataTypes.JSON, allowNull: false },
    subtotal: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    shippingFee: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'shipping_fee' },
    total: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
  },
  {
    sequelize: database,
    tableName: 'admin_orders',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['status', 'created_at'] }, { fields: ['customer_phone'] }],
  },
);

export type AdminAppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export class AdminAppointment extends Model<
  InferAttributes<AdminAppointment>,
  InferCreationAttributes<AdminAppointment>
> {
  declare id: CreationOptional<string>;
  declare customerName: string;
  declare customerEmail: string;
  declare customerPhone: string;
  declare branch: string;
  declare service:
    'Computerized Eye Exam' | 'Frame Fitting & Styling' | 'Lens Replacement Consultation';
  declare preferredDate: string;
  declare preferredTime: string;
  declare status: AdminAppointmentStatus;
  declare notes: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AdminAppointment.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    customerName: { type: DataTypes.STRING(120), allowNull: false, field: 'customer_name' },
    customerEmail: {
      type: DataTypes.STRING(254),
      allowNull: false,
      defaultValue: '',
      field: 'customer_email',
    },
    customerPhone: { type: DataTypes.STRING(40), allowNull: false, field: 'customer_phone' },
    branch: { type: DataTypes.STRING(120), allowNull: false },
    service: {
      type: DataTypes.ENUM(
        'Computerized Eye Exam',
        'Frame Fitting & Styling',
        'Lens Replacement Consultation',
      ),
      allowNull: false,
    },
    preferredDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'preferred_date' },
    preferredTime: { type: DataTypes.STRING(40), allowNull: false, field: 'preferred_time' },
    status: {
      type: DataTypes.ENUM('Pending', 'Confirmed', 'Completed', 'Cancelled'),
      allowNull: false,
      defaultValue: 'Pending',
    },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
  },
  {
    sequelize: database,
    tableName: 'admin_appointments',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['status', 'preferred_date'] }, { fields: ['branch'] }],
  },
);

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { database } from '../config/database';

export class CatalogCategory extends Model<
  InferAttributes<CatalogCategory>,
  InferCreationAttributes<CatalogCategory>
> {
  declare id: string;
  declare name: string;
  declare slug: string;
  declare description: string;
  declare isActive: boolean;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CatalogCategory.init(
  {
    id: { type: DataTypes.STRING(80), primaryKey: true },
    name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
  },
  {
    sequelize: database,
    tableName: 'admin_catalog_categories',
    underscored: true,
    timestamps: true,
  },
);

export class CatalogProduct extends Model<
  InferAttributes<CatalogProduct>,
  InferCreationAttributes<CatalogProduct>
> {
  declare id: string;
  declare code: string;
  declare name: string;
  declare categoryId: string;
  declare shapeCategory: 'round' | 'square' | 'titanium' | 'aviator';
  declare price: number;
  declare images: string[];
  declare tryOnImage: string | null;
  declare material: string;
  declare shape: string;
  declare dimensions: string;
  declare lensWidth: number;
  declare bridgeWidth: number;
  declare templeLength: number;
  declare colorway: string;
  declare weight: string;
  declare description: string;
  declare features: string[];
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CatalogProduct.init(
  {
    id: { type: DataTypes.STRING(80), primaryKey: true },
    code: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    categoryId: {
      type: DataTypes.STRING(80),
      allowNull: false,
      field: 'category_id',
      references: { model: 'admin_catalog_categories', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    shapeCategory: {
      type: DataTypes.ENUM('round', 'square', 'titanium', 'aviator'),
      allowNull: false,
      field: 'shape_category',
    },
    price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    images: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    tryOnImage: { type: DataTypes.TEXT('long'), allowNull: true, field: 'try_on_image' },
    material: { type: DataTypes.STRING(200), allowNull: false, defaultValue: '' },
    shape: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
    dimensions: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
    lensWidth: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'lens_width' },
    bridgeWidth: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'bridge_width' },
    templeLength: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'temple_length' },
    colorway: { type: DataTypes.STRING(120), allowNull: false, defaultValue: '' },
    weight: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
    description: { type: DataTypes.STRING(2000), allowNull: false, defaultValue: '' },
    features: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
  },
  {
    sequelize: database,
    tableName: 'admin_catalog_products',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['category_id'] }, { fields: ['created_at'] }],
  },
);

export class CatalogBranch extends Model<
  InferAttributes<CatalogBranch>,
  InferCreationAttributes<CatalogBranch>
> {
  declare id: string;
  declare name: string;
  declare city: string;
  declare address: string;
  declare phone1: string;
  declare phone2: string;
  declare landline: string;
  declare email: string;
  declare hours: string;
  declare isActive: boolean;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CatalogBranch.init(
  {
    id: { type: DataTypes.STRING(80), primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    city: { type: DataTypes.STRING(80), allowNull: false },
    address: { type: DataTypes.STRING(300), allowNull: false },
    phone1: { type: DataTypes.STRING(40), allowNull: false },
    phone2: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
    landline: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
    email: { type: DataTypes.STRING(254), allowNull: false, defaultValue: '' },
    hours: { type: DataTypes.STRING(150), allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
  },
  { sequelize: database, tableName: 'admin_catalog_branches', underscored: true, timestamps: true },
);

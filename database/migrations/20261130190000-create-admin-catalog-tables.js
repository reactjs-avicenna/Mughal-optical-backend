'use strict';

const { DataTypes } = require('sequelize');

const now = new Date();

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('admin_catalog_categories', {
      id: { type: DataTypes.STRING(80), primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      description: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable('admin_catalog_products', {
      id: { type: DataTypes.STRING(80), primaryKey: true, allowNull: false },
      code: { type: DataTypes.STRING(60), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      category_id: {
        type: DataTypes.STRING(80),
        allowNull: false,
        references: { model: 'admin_catalog_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      shape_category: {
        type: DataTypes.ENUM('round', 'square', 'titanium', 'aviator'),
        allowNull: false,
      },
      price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      images: { type: DataTypes.JSON, allowNull: false },
      try_on_image: { type: DataTypes.TEXT('long'), allowNull: true },
      material: { type: DataTypes.STRING(200), allowNull: false, defaultValue: '' },
      shape: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
      dimensions: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
      lens_width: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      bridge_width: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      temple_length: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      colorway: { type: DataTypes.STRING(120), allowNull: false, defaultValue: '' },
      weight: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
      description: { type: DataTypes.STRING(2000), allowNull: false, defaultValue: '' },
      features: { type: DataTypes.JSON, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admin_catalog_products', ['category_id']);
    await queryInterface.addIndex('admin_catalog_products', ['created_at']);

    await queryInterface.createTable('admin_catalog_branches', {
      id: { type: DataTypes.STRING(80), primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      city: { type: DataTypes.STRING(80), allowNull: false },
      address: { type: DataTypes.STRING(300), allowNull: false },
      phone1: { type: DataTypes.STRING(40), allowNull: false },
      phone2: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
      landline: { type: DataTypes.STRING(40), allowNull: false, defaultValue: '' },
      email: { type: DataTypes.STRING(254), allowNull: false, defaultValue: '' },
      hours: { type: DataTypes.STRING(150), allowNull: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.bulkInsert('admin_catalog_categories', [
      {
        id: 'optical',
        name: 'Eyeglasses',
        slug: 'optical',
        description: 'Prescription optical frames for everyday clarity.',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 'sunglasses',
        name: 'Sunglasses',
        slug: 'sunglasses',
        description: 'Sun frames and timeless outdoor silhouettes.',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('admin_catalog_branches', [
      {
        id: 'baghbanpura',
        name: 'Baghbanpura Branch',
        city: 'Lahore',
        address: '242 G. T. Road, Baghbanpura, Lahore, Pakistan',
        phone1: '+92-313-685-8822',
        phone2: '+92-311-685-8822',
        landline: '+92-423-685-8822',
        email: '',
        hours: 'Mon–Sat: 10:30 AM–9:00 PM',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 'wassanpura',
        name: 'Wassanpura Branch',
        city: 'Lahore',
        address: 'Shop # 39-A WasanPura, Umer Din Road, Shadbagh, Lahore, Pakistan',
        phone1: '+92-302-032-1333',
        phone2: '',
        landline: '+92-423-760-7070',
        email: 'info@mughaloptical.com',
        hours: 'Mon–Sat: 11:00 AM–9:30 PM',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('admin_catalog_branches');
    await queryInterface.dropTable('admin_catalog_products');
    await queryInterface.dropTable('admin_catalog_categories');
  },
};

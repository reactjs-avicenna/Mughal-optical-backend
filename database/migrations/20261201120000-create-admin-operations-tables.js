'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('admin_orders', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      order_number: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      customer_name: { type: DataTypes.STRING(120), allowNull: false },
      customer_email: { type: DataTypes.STRING(254), allowNull: false, defaultValue: '' },
      customer_phone: { type: DataTypes.STRING(40), allowNull: false },
      shipping_address: { type: DataTypes.STRING(500), allowNull: false },
      city: { type: DataTypes.STRING(100), allowNull: false },
      province: { type: DataTypes.STRING(100), allowNull: false },
      payment_method: { type: DataTypes.ENUM('COD', 'Bank Transfer'), allowNull: false },
      status: {
        type: DataTypes.ENUM('Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      items: { type: DataTypes.JSON, allowNull: false },
      subtotal: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      shipping_fee: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      total: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admin_orders', ['status', 'created_at']);
    await queryInterface.addIndex('admin_orders', ['customer_phone']);

    await queryInterface.createTable('admin_appointments', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      customer_name: { type: DataTypes.STRING(120), allowNull: false },
      customer_phone: { type: DataTypes.STRING(40), allowNull: false },
      branch: { type: DataTypes.STRING(120), allowNull: false },
      service: {
        type: DataTypes.ENUM(
          'Computerized Eye Exam',
          'Frame Fitting & Styling',
          'Lens Replacement Consultation',
        ),
        allowNull: false,
      },
      preferred_date: { type: DataTypes.DATEONLY, allowNull: false },
      preferred_time: { type: DataTypes.STRING(40), allowNull: false },
      status: {
        type: DataTypes.ENUM('Pending', 'Confirmed', 'Completed', 'Cancelled'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admin_appointments', ['status', 'preferred_date']);
    await queryInterface.addIndex('admin_appointments', ['branch']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('admin_appointments');
    await queryInterface.dropTable('admin_orders');
  },
};

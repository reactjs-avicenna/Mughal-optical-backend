'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.addColumn('admin_appointments', 'customer_email', {
      type: DataTypes.STRING(254),
      allowNull: false,
      defaultValue: '',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('admin_appointments', 'customer_email');
  },
};

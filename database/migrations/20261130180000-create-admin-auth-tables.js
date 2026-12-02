'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('admin_users', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
      password_hash: { type: DataTypes.STRING(255), allowNull: false },
      role: { type: DataTypes.ENUM('admin'), allowNull: false, defaultValue: 'admin' },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      last_login_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable('admin_refresh_sessions', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      admin_user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'admin_users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admin_refresh_sessions', ['admin_user_id']);
    await queryInterface.addIndex('admin_refresh_sessions', ['expires_at']);

    await queryInterface.createTable('admin_password_reset_tokens', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      admin_user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'admin_users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      consumed_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('admin_password_reset_tokens', ['admin_user_id']);
    await queryInterface.addIndex('admin_password_reset_tokens', ['expires_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('admin_password_reset_tokens');
    await queryInterface.dropTable('admin_refresh_sessions');
    await queryInterface.dropTable('admin_users');
  },
};

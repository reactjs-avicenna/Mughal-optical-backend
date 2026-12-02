import type { Request, Response } from 'express';
import { ApiError } from '../lib/api-error';
import { success } from '../lib/response';
import {
  getAppointment,
  getCustomer,
  getDashboardSummary,
  getOrder,
  listAppointments,
  listCustomers,
  listOrders,
  updateAppointmentStatus,
  updateOrderStatus,
} from '../services/admin-operations-service';
import {
  appointmentStatusSchema,
  orderStatusSchema,
  parseOperationsBody,
  parseOperationsQuery,
} from '../validators/admin-operations';

function idParam(request: Request) {
  const id = request.params.id;
  if (typeof id !== 'string' || !id) {
    throw new ApiError(400, 'INVALID_ID', 'A resource ID is required');
  }
  return id;
}

export async function listOrdersController(request: Request, response: Response) {
  success(request, response, await listOrders(parseOperationsQuery(request.query)));
}

export async function getOrderController(request: Request, response: Response) {
  success(request, response, await getOrder(idParam(request)));
}

export async function updateOrderStatusController(request: Request, response: Response) {
  const { status } = parseOperationsBody(orderStatusSchema, request.body);
  success(request, response, await updateOrderStatus(idParam(request), status));
}

export async function listAppointmentsController(request: Request, response: Response) {
  success(request, response, await listAppointments(parseOperationsQuery(request.query)));
}

export async function getAppointmentController(request: Request, response: Response) {
  success(request, response, await getAppointment(idParam(request)));
}

export async function updateAppointmentStatusController(request: Request, response: Response) {
  const { status } = parseOperationsBody(appointmentStatusSchema, request.body);
  success(request, response, await updateAppointmentStatus(idParam(request), status));
}

export async function listCustomersController(request: Request, response: Response) {
  success(request, response, await listCustomers(parseOperationsQuery(request.query)));
}

export async function getCustomerController(request: Request, response: Response) {
  success(request, response, await getCustomer(idParam(request)));
}

export async function dashboardSummaryController(request: Request, response: Response) {
  success(request, response, await getDashboardSummary());
}

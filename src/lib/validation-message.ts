import type { z } from 'zod';

const fieldLabels: Record<string, string> = {
  address: 'Street address',
  branch: 'Branch',
  branchId: 'Branch',
  category: 'Category',
  city: 'City',
  code: 'Product code',
  colorway: 'Colour',
  currentPassword: 'Current password',
  customerEmail: 'Email address',
  customerName: 'Full name',
  customerPhone: 'Phone number',
  date: 'Date',
  description: 'Description',
  dimensions: 'Frame dimensions',
  email: 'Email address',
  features: 'Product features',
  hours: 'Opening hours',
  id: 'ID',
  images: 'Product images',
  items: 'Cart items',
  limit: 'Page size',
  lensWidth: 'Lens width',
  material: 'Material',
  name: 'Name',
  newPassword: 'New password',
  notes: 'Notes',
  page: 'Page number',
  password: 'Password',
  paymentMethod: 'Payment method',
  phone: 'Phone number',
  price: 'Price',
  preferredDate: 'Appointment date',
  preferredTime: 'Appointment time',
  province: 'Province or region',
  q: 'Search text',
  quantity: 'Quantity',
  service: 'Service',
  shape: 'Frame shape',
  shapeCategory: 'Frame shape',
  shippingAddress: 'Delivery address',
  slug: 'URL key',
  sort: 'Sort order',
  status: 'Status',
  templeLength: 'Temple length',
  token: 'Reset token',
  tryOnImage: 'Try-on image',
  weight: 'Frame weight',
};

function labelForPath(path: PropertyKey[]) {
  const field = [...path].reverse().find((part) => typeof part === 'string');
  if (typeof field !== 'string') return 'Request';
  return (
    fieldLabels[field] ??
    field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
  );
}

function formatIssue(issue: z.core.$ZodIssue) {
  const label = labelForPath(issue.path);
  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined || issue.input === null || issue.input === '') {
        return `${label} is required.`;
      }
      if (issue.expected === 'string') return `${label} must be entered as text.`;
      if (issue.expected === 'number' || issue.expected === 'int') {
        return `${label} must be a number.`;
      }
      if (issue.expected === 'boolean') return `${label} must be selected.`;
      return `${label} has an invalid value.`;
    case 'too_small':
      if (issue.origin === 'string') {
        if (issue.minimum === 1 || issue.input === '') return `${label} is required.`;
        if (label === 'Phone number') {
          return `${label} is too short. Please enter a valid phone number with its area or country code.`;
        }
        return `${label} must be at least ${issue.minimum} character${issue.minimum === 1 ? '' : 's'} long.`;
      }
      if (issue.origin === 'array') {
        return `${label} must include at least ${issue.minimum} item${issue.minimum === 1 ? '' : 's'}.`;
      }
      return `${label} must be at least ${issue.minimum}.`;
    case 'too_big':
      if (issue.origin === 'string') {
        return `${label} must be no more than ${issue.maximum} characters long.`;
      }
      if (issue.origin === 'array') {
        return `${label} can include no more than ${issue.maximum} item${issue.maximum === 1 ? '' : 's'}.`;
      }
      return `${label} must be no more than ${issue.maximum}.`;
    case 'invalid_format':
      if (issue.format === 'email') return `${label} must be a valid email address.`;
      if (label === 'Phone number') {
        return `${label} can contain numbers, spaces, and common phone symbols only.`;
      }
      if (issue.format === 'regex') return `${label} has an invalid format.`;
      if (issue.format === 'url') return `${label} must be a valid web address.`;
      return `${label} has an invalid format.`;
    case 'invalid_value':
      return `Choose a valid ${label.toLowerCase()}.`;
    case 'unrecognized_keys':
      return 'The request contains fields that are not supported.';
    case 'custom':
      if (issue.message.includes('supported image')) {
        return `${label} must be a supported image URL or JPG, PNG, or WebP image.`;
      }
      if (issue.message.includes('18 MB')) {
        return 'Product images must total less than 18 MB.';
      }
      if (issue.message.includes('product and lens combination')) {
        return 'Remove duplicate products with the same lens option from your cart.';
      }
      if (issue.message.includes('at least one field')) {
        return 'Change at least one field before saving.';
      }
      return issue.message;
    default:
      return `${label} is invalid. Please check it and try again.`;
  }
}

export function validationErrorMessage(issues: readonly z.core.$ZodIssue[]) {
  const messages = [...new Set(issues.map(formatIssue))];
  return `Please check your information: ${messages.join(' ')}`;
}

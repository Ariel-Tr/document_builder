import { IFieldDefinition } from 'document-builder/core';

/** The data fields a host app might offer: an invoice with a client and a company. */
export const SAMPLE_SCHEMA: readonly IFieldDefinition[] = [
	{ path: 'company.name', label: 'Company name', type: 'text', example: 'Northwind Supplies' },
	{ path: 'company.logo', label: 'Company logo', type: 'imageUrl' },
	{ path: 'client.name', label: 'Client name', type: 'text', example: 'Ada Mokoena' },
	{ path: 'client.email', label: 'Client email', type: 'text', example: 'ada@example.com' },
	{
		path: 'client.address',
		label: 'Client address',
		type: 'text',
		example: '12 Long Street, Cape Town',
	},
	{ path: 'invoice.number', label: 'Invoice number', type: 'text', example: 'INV-0042' },
	{ path: 'invoice.date', label: 'Invoice date', type: 'date', example: '2026-12-17' },
	{ path: 'invoice.items', label: 'Number of items', type: 'number', example: 3 },
	{
		path: 'invoice.total',
		label: 'Total',
		type: 'currency',
		example: 1250.5,
		currency: 'EUR',
	},
	{ path: 'invoice.paid', label: 'Paid', type: 'boolean', example: false },
];

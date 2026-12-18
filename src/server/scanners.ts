import { createServerFn } from '@tanstack/react-start'
import type { ScannerResponse } from '../types/scanner'

export const getScanners = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ScannerResponse> => {
    const endpoint = process.env.SCANNERS_API_URL
    if (endpoint) {
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to fetch scanners')
      return (await response.json()) as ScannerResponse
    }

    return {
      items: [
        {
          id: 13,
          asset_tag: 'SCANNER BAGGING',
          name: 'BTN777 02',
          model: 'AUTOIDQ9',
          serial_number: 'SN-SCN-TEST-002V2',
          android_id: '52e2325a92e0641b',
          manufacturer: 'SEUIC',
          brand: 'SEUIC',
          device: 'D360',
          product: 'D360g',
          android_version: '13',
          sdk_int: 33,
          status: 'available',
          last_used_by: {
            id: 1,
            name: 'Development User',
            username: 'developer',
          },
        },
        {
          id: 9,
          asset_tag: 'SCN-TESTTTT-001',
          name: 'BTN777 001',
          model: 'AUTOIDQ9',
          serial_number: 'SN-SCN-TEST-001',
          android_id: '588704638a94881d',
          manufacturer: 'SEUIC',
          brand: 'SEUIC',
          device: 'D360',
          product: 'D360g',
          android_version: '13',
          sdk_int: 33,
          status: 'available',
        },
        {
          id: 7,
          asset_tag: 'SCN-TEST-002',
          name: 'Warehouse Scanner 2',
          model: 'Zebra TC22',
          serial_number: 'SN-SCN-TEST-002',
          android_id: 'a1b2c3d4e5f67890',
          manufacturer: 'Zebra Technologies',
          brand: 'Zebra',
          device: 'TC22',
          product: 'TC22',
          android_version: '13',
          sdk_int: 33,
          status: 'available',
        },
        {
          id: 1,
          asset_tag: 'SCN-DEMO-001',
          name: 'Warehouse Scanner 1',
          model: 'Zebra TC22',
          serial_number: 'SN-SCN-DEMO-001',
          android_id: null,
          manufacturer: '',
          brand: '',
          device: '',
          product: '',
          android_version: '',
          sdk_int: 0,
          status: 'available',
        },
      ],
      pagination: { limit: 20, has_more: false },
    }
  },
)

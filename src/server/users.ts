import { createServerFn } from '@tanstack/react-start'
import type { UserResponse } from '../types/user'

export const getUsers = createServerFn({ method: 'GET' }).handler(
  async (): Promise<UserResponse> => {
    const endpoint = process.env.USERS_API_URL
    if (endpoint) {
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to fetch users')
      return (await response.json()) as UserResponse
    }
    return {
      items: [
        {
          id: 1,
          name: 'Development User',
          username: 'developer',
          email: 'developer@example.test',
          age: 30,
          bio: '',
          phone: '',
          job_title: '',
          roles: [{ id: 1, name: 'admin', description: 'Administrator role' }],
        },
      ],
      pagination: { limit: 20, has_more: false },
    }
  },
)

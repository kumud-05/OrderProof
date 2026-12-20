export const getDashboardPath = (role) => {
  const dashboards = {
    Admin: '/admin/dashboard',
    Staff: '/staff/dashboard',
    Customer: '/customer/dashboard',
  }

  return dashboards[role] ?? '/login'
}

export const getApiErrorMessage = (error) => {
  const { data } = error.response ?? {}
  const validationMessages = data?.errors
    ?.map(({ field, message }) => `${field}: ${message}`)
    .join(' ')

  return (
    validationMessages ||
    data?.message ||
    'Something went wrong. Please try again.'
  )
}

import OrderList from '../orders/OrderList'

function OrdersPage() {
  return (
    <OrderList
      role="Admin"
      basePath="/admin/orders"
      allowArchived
      allowDelete
      allowDeleted
      allowCreate
    />
  )
}

export default OrdersPage

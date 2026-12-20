import OrderList from '../orders/OrderList'

function OrdersPage() {
  return (
    <OrderList
      role="Admin"
      basePath="/admin/orders"
      allowArchived
      allowCreate
    />
  )
}

export default OrdersPage

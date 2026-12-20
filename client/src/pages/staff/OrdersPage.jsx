import OrderList from '../orders/OrderList'

function OrdersPage() {
  return <OrderList role="Staff" basePath="/staff/orders" allowCreate />
}

export default OrdersPage

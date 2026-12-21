import OrderList from '../orders/OrderList'

function OrdersPage() {
  return <OrderList role="Staff" basePath="/staff/orders" allowCreate allowDelete />
}

export default OrdersPage

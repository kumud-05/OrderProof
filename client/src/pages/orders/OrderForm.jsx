import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import SpecificationEditor from '../../components/orders/SpecificationEditor'

function OrderForm({ basePath, editing = false }) {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [specifications, setSpecifications] = useState({})
  const [values, setValues] = useState({
    customerId: '',
    title: '',
    description: '',
    quantity: 1,
    quotation: 0,
    deadline: '',
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const requests = [api.get('/orders/customers')]
        if (editing) requests.push(api.get(`/orders/${orderId}`))
        const responses = await Promise.all(requests)
        if (!active) return
        setCustomers(responses[0].data.customers)
        if (editing) {
          const order = responses[1].data.order
          setValues({
            customerId: order.customer?._id ?? order.customer?.id ?? '',
            title: order.title,
            description: order.description ?? '',
            quantity: order.quantity,
            quotation: order.quotation,
            deadline: order.deadline ? new Date(order.deadline).toISOString().slice(0, 10) : '',
          })
          setSpecifications(
            order.specifications && typeof order.specifications === 'object' && !Array.isArray(order.specifications)
              ? order.specifications
              : {},
          )
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load the form.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [editing, orderId])

  const setField = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    const entries = Object.entries(specifications ?? {})
    if (entries.some(([name, specificationValue]) => !name.trim() || String(specificationValue).trim() === '')) {
      setError('Specification names and values cannot be empty.')
      return
    }
    const names = entries.map(([name]) => name.trim().toLowerCase())
    if (new Set(names).size !== names.length) {
      setError('Specification names must be unique.')
      return
    }
    const submittedSpecifications = Object.fromEntries(
      entries.map(([name, specificationValue]) => [name.trim(), specificationValue]),
    )

    setSubmitting(true)

    const payload = {
      title: values.title,
      description: values.description,
      specifications: submittedSpecifications,
      quantity: Number(values.quantity),
      quotation: Number(values.quotation),
      deadline: values.deadline,
    }
    if (!editing) payload.customerId = values.customerId

    try {
      const response = editing
        ? await api.patch(`/orders/${orderId}`, payload)
        : await api.post('/orders', payload)
      const saved = response.data.order
      navigate(`${basePath}/${saved._id}`, { replace: true })
    } catch (requestError) {
      const data = requestError.response?.data
      setError(
        data?.errors?.map((item) => `${item.field}: ${item.message}`).join(' ') ??
          data?.message ??
          'Could not save the order.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <section className="content-card"><LoadingSpinner label="Loading order" /></section>
  }

  return (
    <>
      <PageHeader
        title={editing ? 'Edit order' : 'Create order'}
        description={editing ? 'Update business-managed order information.' : 'Create an order for a Customer.'}
      />
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <form className="content-card" onSubmit={submit}>
        <div className="row g-3">
          {!editing && (
            <div className="col-md-6">
              <label className="form-label" htmlFor="order-customer">Customer</label>
              <select
                className="form-select"
                id="order-customer"
                name="customerId"
                onChange={setField}
                required
                value={values.customerId}
              >
                <option value="">Select a Customer</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name} ({customer.email})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className={editing ? 'col-md-12' : 'col-md-6'}>
            <label className="form-label" htmlFor="order-title">Title</label>
            <input
              className="form-control"
              id="order-title"
              maxLength={160}
              minLength={2}
              name="title"
              onChange={setField}
              required
              value={values.title}
            />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor="order-description">Description</label>
            <textarea
              className="form-control"
              id="order-description"
              maxLength={2000}
              name="description"
              onChange={setField}
              rows={3}
              value={values.description}
            />
          </div>
          <div className="col-12">
            <SpecificationEditor
              idPrefix="order-specification"
              onChange={setSpecifications}
              value={specifications}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="order-quantity">Quantity</label>
            <input
              className="form-control"
              id="order-quantity"
              min="1"
              name="quantity"
              onChange={setField}
              required
              type="number"
              value={values.quantity}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="order-quotation">Quotation</label>
            <input
              className="form-control"
              id="order-quotation"
              min="0"
              name="quotation"
              onChange={setField}
              required
              step="0.01"
              type="number"
              value={values.quotation}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label" htmlFor="order-deadline">Deadline</label>
            <input
              className="form-control"
              id="order-deadline"
              name="deadline"
              onChange={setField}
              required
              type="date"
              value={values.deadline}
            />
          </div>
        </div>
        <div className="d-flex gap-2 mt-4">
          <button className="btn btn-primary" disabled={submitting} type="submit">
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Create order'}
          </button>
          <button className="btn btn-outline-secondary" onClick={() => navigate(-1)} type="button">
            Cancel
          </button>
        </div>
      </form>
    </>
  )
}

export default OrderForm

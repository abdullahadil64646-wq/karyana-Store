import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../utils/supabaseClient'
import AdminLayout from '../../components/Admin/AdminLayout'

export default function AdminCustomers() {
  const { user } = useAuth()
  const router = useRouter()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [customerOrders, setCustomerOrders] = useState([])

  useEffect(() => {
    if (!user) {
      router.push('/login')
      return
    }
    checkAdminAccess()
  }, [user])

  const checkAdminAccess = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('role')
        .eq('user_id', user.id)
        .single()

      if (!customer || customer.role !== 'admin') {
        alert('Access denied. Admin privileges required.')
        router.push('/')
        return
      }

      loadCustomers()
    } catch (error) {
      console.error('Error checking admin access:', error)
      router.push('/')
    }
  }

  const loadCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setCustomers(data || [])
    } catch (error) {
      console.error('Error loading customers:', error)
    }
    setLoading(false)
  }

  const loadCustomerOrders = async (customerId) => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          payment_methods (name),
          delivery_methods (name)
        `)
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setCustomerOrders(data || [])
    } catch (error) {
      console.error('Error loading customer orders:', error)
    }
  }

  const toggleCustomerRole = async (customerId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'customer' : 'admin'
    
    if (!confirm(`Change customer role to ${newRole}?`)) return

    try {
      const { error } = await supabase
        .from('customers')
        .update({ role: newRole })
        .eq('id', customerId)

      if (error) throw error
      
      alert(`Customer role updated to ${newRole}`)
      loadCustomers()
    } catch (error) {
      console.error('Error updating customer role:', error)
      alert('Error updating customer role')
    }
  }

  const viewCustomerDetails = async (customer) => {
    setSelectedCustomer(customer)
    await loadCustomerOrders(customer.id)
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      preparing: 'bg-purple-100 text-purple-800',
      dispatched: 'bg-orange-100 text-orange-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const filteredCustomers = customers.filter(customer =>
    customer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading customers...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customers Management</h1>
          <p className="text-gray-600">Manage customer accounts and view their order history</p>
        </div>

        {/* Search */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Customers
            </label>
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Customer Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                👥
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Customers</h3>
                <p className="text-2xl font-bold text-blue-600">{customers.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                👑
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Admins</h3>
                <p className="text-2xl font-bold text-green-600">
                  {customers.filter(c => c.role === 'admin').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                📅
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">New This Month</h3>
                <p className="text-2xl font-bold text-purple-600">
                  {customers.filter(c => {
                    const customerDate = new Date(c.created_at)
                    const now = new Date()
                    return customerDate.getMonth() === now.getMonth() && 
                           customerDate.getFullYear() === now.getFullYear()
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customers Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {customer.name || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: {customer.id.substring(0, 8)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm text-gray-900">{customer.email}</div>
                        <div className="text-sm text-gray-500">{customer.phone || 'No phone'}</div>
                        <div className="text-xs text-gray-400 truncate max-w-xs">
                          {customer.address || 'No address'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        customer.role === 'admin' 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {customer.role === 'admin' ? '👑 Admin' : '👤 Customer'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(customer.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => viewCustomerDetails(customer)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => toggleCustomerRole(customer.id, customer.role)}
                        className="text-purple-600 hover:text-purple-900"
                      >
                        {customer.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {filteredCustomers.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No customers found
            </div>
          )}
        </div>

        {/* Customer Details Modal */}
        {selectedCustomer && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-medium text-gray-900">
                    Customer Details - {selectedCustomer.name}
                  </h3>
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Customer Info */}
                  <div>
                    <div className="bg-gray-50 p-4 rounded-lg mb-4">
                      <h4 className="font-semibold mb-3">Customer Information</h4>
                      <div className="space-y-2 text-sm">
                        <div><strong>Name:</strong> {selectedCustomer.name}</div>
                        <div><strong>Email:</strong> {selectedCustomer.email}</div>
                        <div><strong>Phone:</strong> {selectedCustomer.phone || 'Not provided'}</div>
                        <div><strong>Role:</strong> 
                          <span className={`ml-2 px-2 py-1 rounded text-xs ${
                            selectedCustomer.role === 'admin' 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {selectedCustomer.role}
                          </span>
                        </div>
                        <div><strong>Address:</strong> {selectedCustomer.address || 'Not provided'}</div>
                        <div><strong>Joined:</strong> {new Date(selectedCustomer.created_at).toLocaleString()}</div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-3">Order Statistics</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-2xl font-bold text-blue-600">{customerOrders.length}</div>
                          <div className="text-gray-600">Total Orders</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-green-600">
                            Rs. {customerOrders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0).toFixed(2)}
                          </div>
                          <div className="text-gray-600">Total Spent</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Order History */}
                  <div>
                    <h4 className="font-semibold mb-3">Order History</h4>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {customerOrders.length > 0 ? (
                        customerOrders.map((order) => (
                          <div key={order.id} className="border border-gray-200 rounded-lg p-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium text-gray-900">
                                  Order #{order.id.substring(0, 8)}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {new Date(order.created_at).toLocaleDateString()}
                                </div>
                                <div className="text-sm text-gray-600">
                                  Payment: {order.payment_methods?.name}
                                </div>
                                <div className="text-sm text-gray-600">
                                  Delivery: {order.delivery_methods?.name}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold text-gray-900">
                                  Rs. {order.total_amount}
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          No orders found for this customer
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
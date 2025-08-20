import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../utils/supabaseClient'
import AdminLayout from '../../components/Admin/AdminLayout'
import Link from 'next/link'

export default function AdminDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    totalCustomers: 0,
    pendingOrders: 0,
    todayOrders: 0
  })
  const [recentOrders, setRecentOrders] = useState([])
  const [loading, setLoading] = useState(true)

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

      loadDashboardData()
    } catch (error) {
      console.error('Error checking admin access:', error)
      router.push('/')
    }
  }

  const loadDashboardData = async () => {
    try {
      // Load statistics
      const [ordersRes, productsRes, customersRes] = await Promise.all([
        supabase.from('orders').select('*'),
        supabase.from('products').select('*').eq('is_active', true),
        supabase.from('customers').select('*')
      ])

      const orders = ordersRes.data || []
      const products = productsRes.data || []
      const customers = customersRes.data || []

      // Calculate stats
      const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0)
      const pendingOrders = orders.filter(order => order.status === 'pending').length
      
      // Today's orders
      const today = new Date().toISOString().split('T')[0]
      const todayOrders = orders.filter(order => 
        order.created_at.split('T')[0] === today
      ).length

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        totalProducts: products.length,
        totalCustomers: customers.length,
        pendingOrders,
        todayOrders
      })

      // Load recent orders
      const { data: recent } = await supabase
        .from('orders')
        .select(`
          *,
          customers (name, email),
          payment_methods (name),
          delivery_methods (name)
        `)
        .order('created_at', { ascending: false })
        .limit(5)

      setRecentOrders(recent || [])
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    }
    setLoading(false)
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

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Welcome back, Master! Here's your store overview.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                📦
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Orders</h3>
                <p className="text-2xl font-bold text-blue-600">{stats.totalOrders}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                💰
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Revenue</h3>
                <p className="text-2xl font-bold text-green-600">Rs. {stats.totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                🛍️
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Products</h3>
                <p className="text-2xl font-bold text-purple-600">{stats.totalProducts}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                👥
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Customers</h3>
                <p className="text-2xl font-bold text-yellow-600">{stats.totalCustomers}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-red-100 text-red-600">
                ⏰
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Pending Orders</h3>
                <p className="text-2xl font-bold text-red-600">{stats.pendingOrders}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
                📈
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Today's Orders</h3>
                <p className="text-2xl font-bold text-indigo-600">{stats.todayOrders}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Link href="/admin/products" className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg text-center transition-colors">
            <div className="text-2xl mb-2">📦</div>
            <div className="font-semibold">Manage Products</div>
          </Link>
          
          <Link href="/admin/orders" className="bg-green-600 hover:bg-green-700 text-white p-4 rounded-lg text-center transition-colors">
            <div className="text-2xl mb-2">📋</div>
            <div className="font-semibold">View Orders</div>
          </Link>
          
          <Link href="/admin/customers" className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg text-center transition-colors">
            <div className="text-2xl mb-2">👥</div>
            <div className="font-semibold">Manage Customers</div>
          </Link>
          
          <Link href="/admin/analytics" className="bg-orange-600 hover:bg-orange-700 text-white p-4 rounded-lg text-center transition-colors">
            <div className="text-2xl mb-2">📊</div>
            <div className="font-semibold">Analytics</div>
          </Link>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Recent Orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{order.id.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {order.customers?.name || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {order.customers?.email || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      Rs. {order.total_amount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {recentOrders.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No orders found
            </div>
          )}
          
          <div className="px-6 py-4 border-t border-gray-200">
            <Link href="/admin/orders" className="text-blue-600 hover:text-blue-800 font-medium">
              View all orders →
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

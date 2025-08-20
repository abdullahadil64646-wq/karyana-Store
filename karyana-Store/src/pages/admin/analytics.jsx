import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../utils/supabaseClient'
import AdminLayout from '../../components/Admin/AdminLayout'

export default function AdminAnalytics() {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    topProducts: [],
    revenueByMonth: [],
    orderStatusBreakdown: {},
    paymentMethodStats: [],
    deliveryMethodStats: []
  })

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

      loadAnalytics()
    } catch (error) {
      console.error('Error checking admin access:', error)
      router.push('/')
    }
  }

  const loadAnalytics = async () => {
    try {
      // Load all orders with related data
      const { data: orders } = await supabase
        .from('orders')
        .select(`
          *,
          payment_methods (name),
          delivery_methods (name),
          order_items (
            quantity,
            total_price,
            products (name)
          )
        `)

      // Load products for top products calculation
      const { data: orderItems } = await supabase
        .from('order_items')
        .select(`
          quantity,
          total_price,
          products (name)
        `)

      if (orders) {
        const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0)
        const totalOrders = orders.length
        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

        // Order status breakdown
        const statusBreakdown = orders.reduce((acc, order) => {
          acc[order.status] = (acc[order.status] || 0) + 1
          return acc
        }, {})

        // Payment method stats
        const paymentStats = orders.reduce((acc, order) => {
          const method = order.payment_methods?.name || 'Unknown'
          const existing = acc.find(item => item.name === method)
          if (existing) {
            existing.count += 1
            existing.revenue += parseFloat(order.total_amount)
          } else {
            acc.push({
              name: method,
              count: 1,
              revenue: parseFloat(order.total_amount)
            })
          }
          return acc
        }, [])

        // Delivery method stats
        const deliveryStats = orders.reduce((acc, order) => {
          const method = order.delivery_methods?.name || 'Unknown'
          const existing = acc.find(item => item.name === method)
          if (existing) {
            existing.count += 1
          } else {
            acc.push({
              name: method,
              count: 1
            })
          }
          return acc
        }, [])

        // Top products by quantity sold
        const productStats = orderItems?.reduce((acc, item) => {
          const productName = item.products?.name || 'Unknown'
          const existing = acc.find(p => p.name === productName)
          if (existing) {
            existing.quantity += item.quantity
            existing.revenue += parseFloat(item.total_price)
          } else {
            acc.push({
              name: productName,
              quantity: item.quantity,
              revenue: parseFloat(item.total_price)
            })
          }
          return acc
        }, []) || []

        const topProducts = productStats
          .sort((a, b) => b.quantity - a.quantity)
          .slice(0, 5)

        // Revenue by month (last 6 months)
        const revenueByMonth = []
        for (let i = 5; i >= 0; i--) {
          const date = new Date()
          date.setMonth(date.getMonth() - i)
          const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
          
          const monthRevenue = orders
            .filter(order => order.created_at.startsWith(monthYear))
            .reduce((sum, order) => sum + parseFloat(order.total_amount), 0)
          
          revenueByMonth.push({
            month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
            revenue: monthRevenue
          })
        }

        setAnalytics({
          totalRevenue,
          totalOrders,
          averageOrderValue,
          topProducts,
          revenueByMonth,
          orderStatusBreakdown: statusBreakdown,
          paymentMethodStats: paymentStats,
          deliveryMethodStats: deliveryStats
        })
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600">Track your store performance and insights</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                💰
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Revenue</h3>
                <p className="text-2xl font-bold text-green-600">
                  Rs. {analytics.totalRevenue.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                📦
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Total Orders</h3>
                <p className="text-2xl font-bold text-blue-600">{analytics.totalOrders}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                📊
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Avg Order Value</h3>
                <p className="text-2xl font-bold text-purple-600">
                  Rs. {analytics.averageOrderValue.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts and Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by Month */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend (Last 6 Months)</h3>
            <div className="space-y-3">
              {analytics.revenueByMonth.map((item, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">{item.month}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ 
                          width: `${analytics.totalRevenue > 0 ? (item.revenue / analytics.totalRevenue * 100) : 0}%` 
                        }}
                      ></div>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      Rs. {item.revenue.toFixed(0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Selling Products</h3>
            <div className="space-y-3">
              {analytics.topProducts.map((product, index) => (
                <div key={index} className="flex justify-between items-center">
                  <div>
                    <span className="text-sm font-medium text-gray-900">{product.name}</span>
                    <div className="text-xs text-gray-500">Qty: {product.quantity}</div>
                  </div>
                  <span className="text-sm font-semibold text-green-600">
                    Rs. {product.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
              {analytics.topProducts.length === 0 && (
                <div className="text-center py-4 text-gray-500">No products sold yet</div>
              )}
            </div>
          </div>

          {/* Order Status Breakdown */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status Breakdown</h3>
            <div className="space-y-3">
              {Object.entries(analytics.orderStatusBreakdown).map(([status, count]) => (
                <div key={status} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600 capitalize">{status}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ 
                          width: `${analytics.totalOrders > 0 ? (count / analytics.totalOrders * 100) : 0}%` 
                        }}
                      ></div>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h3>
            <div className="space-y-3">
              {analytics.paymentMethodStats.map((method, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">{method.name}</span>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">{method.count} orders</div>
                    <div className="text-xs text-green-600">Rs. {method.revenue.toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Delivery Methods Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Delivery Methods Usage</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Orders
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Percentage
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {analytics.deliveryMethodStats.map((method, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {method.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {method.count}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {analytics.totalOrders > 0 ? ((method.count / analytics.totalOrders) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../utils/supabaseClient'
import { useAuth } from './AuthContext'

const CartContext = createContext()

export function useCart() {
  return useContext(CartContext)
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  // Load cart from database when user logs in
  useEffect(() => {
    if (user) {
      loadCart()
    } else {
      setCartItems([])
    }
  }, [user])

  const loadCart = async () => {
    if (!user) return

    setLoading(true)
    try {
      // Get customer ID first
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (customer) {
        const { data: cart } = await supabase
          .from('cart')
          .select(`
            id,
            quantity,
            products (
              id,
              name,
              price,
              image_url,
              stock
            )
          `)
          .eq('customer_id', customer.id)

        setCartItems(cart || [])
      }
    } catch (error) {
      console.error('Error loading cart:', error)
    }
    setLoading(false)
  }

  const addToCart = async (product, quantity = 1) => {
    if (!user) {
      alert('Please login to add items to cart')
      return
    }

    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!customer) return

      // Check if item already in cart
      const existingItem = cartItems.find(item => item.products.id === product.id)

      if (existingItem) {
        // Update quantity
        const newQuantity = existingItem.quantity + quantity
        const { error } = await supabase
          .from('cart')
          .update({ quantity: newQuantity })
          .eq('id', existingItem.id)

        if (!error) {
          setCartItems(items =>
            items.map(item =>
              item.id === existingItem.id
                ? { ...item, quantity: newQuantity }
                : item
            )
          )
        }
      } else {
        // Add new item
        const { data, error } = await supabase
          .from('cart')
          .insert([
            {
              customer_id: customer.id,
              product_id: product.id,
              quantity: quantity
            }
          ])
          .select(`
            id,
            quantity,
            products (
              id,
              name,
              price,
              image_url,
              stock
            )
          `)

        if (!error && data) {
          setCartItems(items => [...items, data[0]])
        }
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
    }
  }

  const removeFromCart = async (cartId) => {
    try {
      const { error } = await supabase
        .from('cart')
        .delete()
        .eq('id', cartId)

      if (!error) {
        setCartItems(items => items.filter(item => item.id !== cartId))
      }
    } catch (error) {
      console.error('Error removing from cart:', error)
    }
  }

  const updateQuantity = async (cartId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartId)
      return
    }

    try {
      const { error } = await supabase
        .from('cart')
        .update({ quantity: newQuantity })
        .eq('id', cartId)

      if (!error) {
        setCartItems(items =>
          items.map(item =>
            item.id === cartId
              ? { ...item, quantity: newQuantity }
              : item
          )
        )
      }
    } catch (error) {
      console.error('Error updating quantity:', error)
    }
  }

  const clearCart = async () => {
    if (!user) return

    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (customer) {
        const { error } = await supabase
          .from('cart')
          .delete()
          .eq('customer_id', customer.id)

        if (!error) {
          setCartItems([])
        }
      }
    } catch (error) {
      console.error('Error clearing cart:', error)
    }
  }

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.products.price * item.quantity)
    }, 0)
  }

  const getCartCount = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0)
  }

  const value = {
    cartItems,
    loading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
    loadCart
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
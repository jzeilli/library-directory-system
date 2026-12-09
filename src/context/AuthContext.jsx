
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) throw error

    setProfile(data)
    return data
  }

  async function refreshProfile() {
    if (!session?.user?.id) return null
    return await loadProfile(session.user.id)
  }

  useEffect(() => {
    let mounted = true

    async function initialize() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error

        if (!mounted) return

        setSession(data.session)

        if (data.session) {
          await loadProfile(data.session.user.id)
        }
      } catch (error) {
        console.error('Profile loading error:', error)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initialize()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)

        if (newSession) {
          setTimeout(() => {
            loadProfile(newSession.user.id).catch(console.error)
          }, 0)
        } else {
          setProfile(null)
        }
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const value = {
    session,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
    refreshProfile,
    signIn: (email, password) =>
      supabase.auth.signInWithPassword({ email, password }),
    signUp: (fullName, email, password) =>
      supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      }),
    signOut: () => supabase.auth.signOut(),
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

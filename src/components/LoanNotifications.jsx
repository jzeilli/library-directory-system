import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

// A short two-note chime made in the browser (no sound file needed)
function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    const ctx = new Ctx()
    ;[660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = ctx.currentTime + i * 0.18
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.35)
    })
    setTimeout(() => ctx.close(), 1000)
  } catch {
    // If the browser blocks sound, the popup still shows
  }
}

export default function LoanNotifications() {
  const { isAdmin, session } = useAuth()
  const [notes, setNotes] = useState([])
  const counter = useRef(0)

  function notify(text) {
    const id = ++counter.current
    setNotes((list) => [...list, { id, text }])
    playChime()
    setTimeout(() => {
      setNotes((list) => list.filter((n) => n.id !== id))
    }, 6000)
  }

  async function bookTitle(bookId) {
    const { data } = await supabase
      .from('books')
      .select('title')
      .eq('id', bookId)
      .single()
    return data?.title || 'a book'
  }

  useEffect(() => {
    if (!session) return

    const channel = supabase.channel(`loan-alerts-${session.user.id}`)

    if (isAdmin) {
      // Librarian: a member just asked to borrow a book
      channel.on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'loans' },
        async (payload) => {
          if (payload.new.status !== 'requested') return
          const title = await bookTitle(payload.new.book_id)
          notify(`New loan request for "${title}".`)
        }
      )

      // Librarian: someone just signed in
      channel.on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'login_activity' },
        (payload) => {
          if (payload.new.user_id === session.user.id) return
          notify(`${payload.new.full_name || payload.new.email} just signed in.`)
        }
      )
    } else {
      // Member: the librarian changed one of my requests
      channel.on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'loans',
          filter: `user_id=eq.${session.user.id}`,
        },
        async (payload) => {
          if (payload.old.status !== 'requested') return
          if (payload.new.status === 'requested') return
          const title = await bookTitle(payload.new.book_id)
          if (payload.new.status === 'active') {
            notify(`Your request for "${title}" was approved. You can pick it up.`)
          } else {
            notify(`Your request for "${title}" was updated: ${payload.new.status}.`)
          }
        }
      )
    }

    channel.subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [session, isAdmin])

  if (notes.length === 0) return null

  return (
    <div className="notify-wrap">
      {notes.map((n) => (
        <div key={n.id} className="notify-card">
          <Bell size={18} />
          <span>{n.text}</span>
        </div>
      ))}
    </div>
  )
}
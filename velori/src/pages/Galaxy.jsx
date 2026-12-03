import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Galaxy() {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [unlockAt, setUnlockAt] = useState('')
  const [opened, setOpened] = useState(null)
  const [error, setError] = useState('')

  async function loadNotes() {
    const { data } = await supabase
      .from('notes')
      .select('id, unlock_at, created_at')
      .order('created_at', { ascending: false })
    setNotes(data ?? [])
  }

  useEffect(() => { loadNotes() }, [])

  async function sendNote(e) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.rpc('create_note', {
      p_title: title,
      p_body: body,
      p_unlock_at: unlockAt ? new Date(unlockAt).toISOString() : null,
    })
    if (error) return setError(error.message)
    setTitle(''); setBody(''); setUnlockAt('')
    loadNotes()
  }

  async function openNote(id) {
    setError('')
    const { data } = await supabase
      .from('note_contents')
      .select('title, body')
      .eq('note_id', id)
      .maybeSingle()
    if (!data) return setError('This note is still sealed.')
    setOpened(data)
  }

  const isSealed = (n) => n.unlock_at && new Date(n.unlock_at) > new Date()

  return (
    <div>
      <button onClick={() => supabase.auth.signOut()}>Log out</button>

      <form onSubmit={sendNote}>
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea placeholder="Write to the future..." value={body}
          onChange={(e) => setBody(e.target.value)} required />
        <label>
          Unlock on (leave empty for open anytime)
          <input type="datetime-local" value={unlockAt}
            onChange={(e) => setUnlockAt(e.target.value)} />
        </label>
        <button type="submit">Send to space</button>
      </form>

      {error && <p>{error}</p>}

      <ul>
        {notes.map((n) => (
          <li key={n.id}>
            {isSealed(n)
              ? `Sealed until ${new Date(n.unlock_at).toLocaleString()}`
              : <button onClick={() => openNote(n.id)}>Open note</button>}
          </li>
        ))}
      </ul>

      {opened && (
        <div>
          <h2>{opened.title}</h2>
          <p>{opened.body}</p>
          <button onClick={() => setOpened(null)}>Close</button>
        </div>
      )}
    </div>
  )
}
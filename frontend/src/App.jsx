import { useState, useEffect } from 'react'
import './App.css'

function Comment({ comment, addReply, level = 0 }) {
  const [replyText, setReplyText] = useState('')
  const [showReplyInput, setShowReplyInput] = useState(false)

  const handleReply = () => {
    if (!replyText.trim()) return
    addReply(comment.id, replyText.trim())
    setReplyText('')
    setShowReplyInput(false)
  }

  return (
    <div style={{ marginLeft: level * 20 + 'px', marginTop: '0.5rem' }}>
      <div>
        <strong>{comment.author}</strong>: {comment.text}
        <button
          style={{ marginLeft: '10px' }}
          onClick={() => setShowReplyInput(!showReplyInput)}
        >
          Reply
        </button>
      </div>

      {showReplyInput && (
        <div style={{ marginTop: '0.3rem' }}>
          <input
            type="text"
            placeholder={`Reply to ${comment.author}`}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <button onClick={handleReply}>Send</button>
        </div>
      )}

      {/* Recursive rendering of replies */}
      {comment.replies.map((reply) => (
        <Comment key={reply.id} comment={reply} addReply={addReply} level={level + 1} />
      ))}
    </div>
  )
}

export default function App() {
  const [comments, setComments] = useState(() => {
    const saved = localStorage.getItem('comments')
    return saved ? JSON.parse(saved) : []
  })
  const [newComment, setNewComment] = useState('')

  // Persist comments
  useEffect(() => {
    localStorage.setItem('comments', JSON.stringify(comments))
  }, [comments])

  // Utility to generate unique IDs
  const generateId = () => '_' + Math.random().toString(36).substr(2, 9)

  // Add top-level comment
  const addComment = () => {
    if (!newComment.trim()) return
    setComments([
      ...comments,
      { id: generateId(), author: 'You', text: newComment.trim(), replies: [] },
    ])
    setNewComment('')
  }

  // Add reply to any comment by id (recursive)
  const addReply = (id, text) => {
    const addReplyRecursive = (items) => {
      return items.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            replies: [
              ...item.replies,
              { id: generateId(), author: 'You', text, replies: [] },
            ],
          }
        }
        if (item.replies.length > 0) {
          return { ...item, replies: addReplyRecursive(item.replies) }
        }
        return item
      })
    }
    setComments(addReplyRecursive(comments))
  }

  return (
    <div style={{ padding: '1rem' }}>
      <h2>Comments</h2>
      <div>
        <input
          type="text"
          placeholder="Add a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button onClick={addComment}>Comment</button>
      </div>

      <div style={{ marginTop: '1rem' }}>
        {comments.map((comment) => (
          <Comment key={comment.id} comment={comment} addReply={addReply} />
        ))}
      </div>
    </div>
  )
}
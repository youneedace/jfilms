import React, { useState } from 'react';
import { Heart, MessageSquare, Repeat, Bookmark, Send, ShieldAlert, Edit, Trash, CheckCircle } from 'lucide-react';

export default function PostCard({ post, onAddPoints, onUpdatePost, onDeletePost }) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content);

  const handleLike = () => {
    const isLiked = !post.hasLiked;
    const updatedPost = {
      ...post,
      hasLiked: isLiked,
      likesCount: post.likesCount + (isLiked ? 1 : -1)
    };
    onUpdatePost(updatedPost);

    if (isLiked) {
      onAddPoints(2, 'Liked a community post', 'points');
    }
  };

  const handleRepost = () => {
    const isReposted = !post.hasReposted;
    const updatedPost = {
      ...post,
      hasReposted: isReposted,
      repostsCount: post.repostsCount + (isReposted ? 1 : -1)
    };
    onUpdatePost(updatedPost);

    if (isReposted) {
      onAddPoints(5, 'Shared neighborhood post', 'points');
    }
  };

  const handleBookmark = () => {
    const isBookmarked = !post.hasBookmarked;
    const updatedPost = {
      ...post,
      hasBookmarked: isBookmarked,
      bookmarksCount: post.bookmarksCount + (isBookmarked ? 1 : -1)
    };
    onUpdatePost(updatedPost);

    if (isBookmarked) {
      onAddPoints(3, 'Saved post to bookmarks', 'success');
    }
  };

  const handleAddComment = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const newCommentItem = {
      id: Date.now(),
      author: {
        name: "Selah Rodriguez",
        handle: "@spurs_fan_user",
        avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80"
      },
      content: newComment,
      createdAt: "Just now"
    };

    const updatedPost = {
      ...post,
      comments: [...post.comments, newCommentItem]
    };
    onUpdatePost(updatedPost);
    setNewComment('');
    onAddPoints(5, 'Replied to neighborhood discussion', 'points');
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editedContent.trim()) return;

    const updatedPost = {
      ...post,
      content: editedContent
    };
    onUpdatePost(updatedPost);
    setIsEditing(false);
    onAddPoints(10, 'Edited community post', 'success');
  };

  const isOwnPost = post.author.handle === '@spurs_fan_user';

  return (
    <article className="spurs-card animate-fade-in" style={{ padding: '16px', position: 'relative', marginBottom: '12px', backgroundColor: '#FFFFFF' }}>
      
      {/* Header Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        
        {/* User image avatar */}
        {post.author.avatarUrl ? (
          <img 
            src={post.author.avatarUrl} 
            alt={post.author.name} 
            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)', flexShrink: 0 }} 
          />
        ) : (
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--nextdoor-bg-light)', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem', border: '1px solid var(--border-color)', flexShrink: 0 }}>
            {post.author.name[0]}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--nextdoor-blue-text)' }}>{post.author.name}</span>
            {post.author.isVerifiedBusiness && (
              <span className="badge-spurs badge-spurs-teal" style={{ fontSize: '0.62rem', padding: '1px 6px' }}>Verified Sponsor</span>
            )}
            
            {/* Edit / Delete actions on own post */}
            {isOwnPost && !isEditing && (
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => setIsEditing(true)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                  aria-label="Edit post"
                >
                  <Edit size={14} />
                </button>
                <button 
                  onClick={() => onDeletePost && onDeletePost(post.id)}
                  style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                  aria-label="Delete post"
                >
                  <Trash size={14} />
                </button>
              </div>
            )}
          </div>
          
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>{post.location}</span>
            <span>•</span>
            <span>{post.createdAt}</span>
          </span>
        </div>
      </div>

      {/* Description caption */}
      <div style={{ marginBottom: '12px' }}>
        {isEditing ? (
          <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="spurs-input"
              style={{ minHeight: '60px', resize: 'none', fontSize: '0.88rem' }}
              required
            />
            <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end' }}>
              <button 
                type="submit" 
                className="btn-spurs btn-spurs-primary" 
                style={{ padding: '4px 10px', fontSize: '0.75rem', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)' }}
              >
                Save
              </button>
              <button 
                type="button" 
                className="btn-spurs" 
                style={{ padding: '4px 10px', fontSize: '0.75rem' }} 
                onClick={() => { setIsEditing(false); setEditedContent(post.content); }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <p style={{ fontSize: '0.92rem', color: 'var(--nextdoor-blue-text)', lineHeight: '1.4' }}>
            {post.content}
          </p>
        )}
      </div>

      {/* Post Image */}
      {post.image && !isEditing && (
        <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', marginBottom: '12px', maxHeight: '280px' }}>
          <img src={post.image} alt="Post media content" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
      )}

      {/* Interaction Details */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <span>{post.likesCount} likes</span>
          <span>{post.comments.length} replies</span>
        </div>
        <span className="badge-spurs" style={{ fontSize: '0.7rem', padding: '2px 8px', fontWeight: '600' }}>
          {post.category}
        </span>
      </div>

      {/* Actions Row */}
      <div style={{ display: 'flex', gap: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
        <button 
          onClick={handleLike} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: post.hasLiked ? 'var(--nextdoor-green)' : 'var(--text-secondary)' }}
        >
          <Heart size={16} style={{ fill: post.hasLiked ? 'var(--nextdoor-green)' : 'none' }} />
          <span>Like</span>
        </button>
        <button 
          onClick={() => setShowComments(!showComments)} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: showComments ? 'var(--nextdoor-green)' : 'var(--text-secondary)' }}
        >
          <MessageSquare size={16} />
          <span>Reply</span>
        </button>
        <button 
          onClick={handleRepost} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: post.hasReposted ? 'var(--nextdoor-green)' : 'var(--text-secondary)' }}
        >
          <Repeat size={16} />
          <span>Share</span>
        </button>
        <button 
          onClick={handleBookmark} 
          style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: post.hasBookmarked ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)' }}
        >
          <Bookmark size={16} style={{ fill: post.hasBookmarked ? 'var(--nextdoor-blue-text)' : 'none' }} />
        </button>
        <button 
          onClick={() => onAddPoints(5, 'Reported post for safety check', 'success')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}
          aria-label="Report post"
        >
          <ShieldAlert size={16} />
        </button>
      </div>

      {/* Nested comments panel */}
      {showComments && (
        <div style={{ marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto', marginBottom: '10px' }}>
            {post.comments.map((comment) => (
              <div key={comment.id} style={{ display: 'flex', gap: '8px', fontSize: '0.82rem' }}>
                <img 
                  src={comment.author.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60"} 
                  alt={comment.author.name} 
                  style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} 
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                    <span style={{ fontWeight: '700', fontSize: '0.78rem', color: 'var(--nextdoor-blue-text)' }}>{comment.author.name}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{comment.createdAt}</span>
                  </div>
                  <p style={{ color: 'var(--nextdoor-blue-text)', lineHeight: '1.3' }}>{comment.content}</p>
                </div>
              </div>
            ))}
            {post.comments.length === 0 && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                No replies yet.
              </div>
            )}
          </div>
          <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              placeholder="Write a reply..." 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="spurs-input"
              style={{ padding: '6px 12px', fontSize: '0.82rem', flexGrow: 1 }}
            />
            <button type="submit" className="btn-spurs" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

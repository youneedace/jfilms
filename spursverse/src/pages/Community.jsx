import React, { useState } from 'react';
import PostCard from '../components/PostCard';
import { Send, Image, BarChart3, Plus, X, Loader2, Search } from 'lucide-react';

const CATEGORIES = [
  "All",
  "General Discussion",
  "Game Day Threads",
  "Spurs News",
  "Trade Rumors",
  "Spurs Memes",
  "Tickets Marketplace",
  "Watch Parties",
  "Local Deals",
  "Fan Photos",
  "NBA Discussion"
];

export default function Community({ posts, setPosts, onAddPoints, onUpdatePost }) {
  const [activeCategory, setActiveCategory] = useState("All");
  
  // Search query state
  const [searchQuery, setSearchQuery] = useState('');

  // Composer State
  const [postText, setPostText] = useState('');
  const [postCategory, setPostCategory] = useState('General Discussion');
  const [imageUrl, setImageUrl] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  
  // Poll Builder State
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);

  // Load More Simulation
  const [loadingMore, setLoadingMore] = useState(false);

  const handleAddPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleRemovePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, idx) => idx !== index));
    }
  };

  const handlePollOptionChange = (index, value) => {
    const updated = [...pollOptions];
    updated[index] = value;
    setPollOptions(updated);
  };

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!postText.trim()) return;

    let pollObject = null;
    if (showPollBuilder && pollQuestion.trim()) {
      const validOptions = pollOptions.filter(opt => opt.trim() !== '');
      if (validOptions.length >= 2) {
        pollObject = {
          question: pollQuestion,
          options: validOptions.map(opt => ({ text: opt, votes: 0 })),
          totalVotes: 0,
          userVotedOption: null
        };
      }
    }

    const newPost = {
      id: Date.now(),
      author: {
        name: "You (SpursFan)",
        handle: "@spurs_fan_user",
        avatarGradient: "linear-gradient(135deg, #2EC4C7, #FF8A00)",
        favoritePlayer: "Victor Wembanyama",
        reputation: 100,
        badge: "Fiesta Fan"
      },
      category: postCategory,
      content: postText,
      image: imageUrl.trim() ? imageUrl.trim() : null,
      poll: pollObject,
      likesCount: 0,
      hasLiked: false,
      repostsCount: 0,
      hasReposted: false,
      bookmarksCount: 0,
      hasBookmarked: false,
      tags: postText.match(/#[a-zA-Z0-9_]+/g) || [],
      comments: [],
      createdAt: "Just now"
    };

    setPosts([newPost, ...posts]);
    
    // Clear Composer
    setPostText('');
    setImageUrl('');
    setShowImageInput(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setShowPollBuilder(false);

    // Give points!
    onAddPoints(10, 'Created a post in Community', 'points');
  };

  const handleLoadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
      const olderPosts = [
        {
          id: Date.now() + 10,
          author: {
            name: "SA_TacoFan",
            handle: "@taco_fan_sa",
            avatarGradient: "linear-gradient(135deg, #FF8A00, #FF4D8D)",
            favoritePlayer: "Keldon Johnson",
            reputation: 680,
            badge: "Local Regular"
          },
          category: "General Discussion",
          content: "Keldon Johnson coming off the bench is honestly a luxury. His energy is unmatched, and he keeps the second unit going. Total team player.",
          likesCount: 94,
          hasLiked: false,
          repostsCount: 10,
          bookmarksCount: 4,
          comments: [],
          createdAt: "1 day ago"
        },
        {
          id: Date.now() + 11,
          author: {
            name: "SilverBlackHeart",
            handle: "@silver_black_heart",
            avatarGradient: "linear-gradient(135deg, #8A8D8F, #0F0F10)",
            favoritePlayer: "David Robinson",
            reputation: 4320,
            badge: "Spurs Veteran"
          },
          category: "Watch Parties",
          content: "Spurs watch party at the Riverwalk tonight was legendary. Met so many amazing fans. This community is unmatched. GO SPURS GO!",
          image: "https://images.unsplash.com/photo-1540747737956-3787293ac267?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
          likesCount: 178,
          hasLiked: false,
          repostsCount: 32,
          bookmarksCount: 18,
          comments: [],
          createdAt: "2 days ago"
        }
      ];
      setPosts(prev => [...prev, ...olderPosts]);
      setLoadingMore(false);
      onAddPoints(5, 'Explored older community discussions', 'points');
    }, 1200);
  };

  // Filter posts based on category and search query
  const filteredPosts = posts.filter(post => {
    const matchesCategory = activeCategory === "All" || post.category === activeCategory;
    const matchesSearch = post.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (post.author.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (post.tags && post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
    return matchesCategory && matchesSearch;
  });

  return (
    <div style={containerStyle} className="animate-fade-in">
      
      {/* Sticky Header Row */}
      <div className="section-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title">Explore Forums</h2>
          <span style={subHeaderTextStyle}>{filteredPosts.length} posts found</span>
        </div>
        
        {/* Search Input Bar */}
        <div style={searchBarContainerStyle}>
          <Search size={16} color="var(--text-secondary)" style={searchIconStyle} />
          <input
            type="text"
            placeholder="Search keywords, #hashtags, users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="spurs-input"
            style={searchInputStyle}
          />
        </div>
      </div>

      <div style={contentWrapperStyle}>
        
        {/* Categories Carousel */}
        <div style={categoriesContainerStyle}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className="btn-spurs"
              style={{
                borderRadius: '9999px',
                fontSize: '0.8rem',
                padding: '6px 12px',
                flexShrink: 0,
                backgroundColor: activeCategory === cat ? 'var(--text-primary)' : 'transparent',
                color: activeCategory === cat ? 'var(--bg-color)' : 'var(--text-secondary)',
                borderColor: activeCategory === cat ? 'var(--text-primary)' : 'var(--border-color)'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Post Composer */}
        <div className="spurs-card" style={composerCardStyle}>
          <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={composerHeaderStyle}>
              <div style={avatarStyle}>SF</div>
              <textarea
                placeholder={`Post to #${postCategory}...`}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                style={textareaStyle}
              />
            </div>

            {/* Attachments inputs */}
            {showImageInput && (
              <div style={inputRowStyle}>
                <input 
                  type="text" 
                  placeholder="Paste Image URL..." 
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="spurs-input"
                  style={{ fontSize: '0.82rem' }}
                />
                <button 
                  type="button" 
                  style={closeBtnStyle} 
                  onClick={() => { setShowImageInput(false); setImageUrl(''); }}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {showPollBuilder && (
              <div style={pollBuilderCardStyle}>
                <div style={pollBuilderHeaderStyle}>
                  <span style={pollBuilderTitleStyle}>Community Poll</span>
                  <button 
                    type="button" 
                    style={closeBtnStyle} 
                    onClick={() => setShowPollBuilder(false)}
                  >
                    <X size={14} />
                  </button>
                </div>
                
                <input
                  type="text"
                  placeholder="Ask a question..."
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  className="spurs-input"
                  style={{ marginBottom: '8px', fontSize: '0.85rem' }}
                />

                <div style={pollOptionsListStyle}>
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} style={optionInputRowStyle}>
                      <input
                        type="text"
                        placeholder={`Option ${idx + 1}`}
                        value={opt}
                        onChange={(e) => handlePollOptionChange(idx, e.target.value)}
                        className="spurs-input"
                        style={{ fontSize: '0.82rem', padding: '6px 10px' }}
                      />
                      {pollOptions.length > 2 && (
                        <button 
                          type="button" 
                          style={removeOptionBtnStyle} 
                          onClick={() => handleRemovePollOption(idx)}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {pollOptions.length < 5 && (
                  <button 
                    type="button" 
                    style={addOptionBtnStyle} 
                    onClick={handleAddPollOption}
                  >
                    <Plus size={12} /> Add Option
                  </button>
                )}
              </div>
            )}

            <div style={composerActionsRowStyle}>
              <div style={attachmentIconsStyle}>
                <button
                  type="button"
                  onClick={() => { setShowImageInput(!showImageInput); setShowPollBuilder(false); }}
                  style={{
                    ...attachmentBtnStyle,
                    color: showImageInput ? 'var(--fiesta-pink)' : 'var(--text-secondary)'
                  }}
                  title="Add Image"
                >
                  <Image size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => { setShowPollBuilder(!showPollBuilder); setShowImageInput(false); }}
                  style={{
                    ...attachmentBtnStyle,
                    color: showPollBuilder ? 'var(--fiesta-teal)' : 'var(--text-secondary)'
                  }}
                  title="Create Poll"
                >
                  <BarChart3 size={16} />
                </button>

                <select 
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value)}
                  className="spurs-select"
                >
                  {CATEGORIES.slice(1).map((cat) => (
                    <option key={cat} value={cat} style={{ background: 'var(--surface-color)' }}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button 
                type="submit" 
                className="btn-spurs btn-spurs-primary" 
                style={{ padding: '6px 14px', borderRadius: '4px' }}
                disabled={!postText.trim()}
              >
                Post <Send size={12} />
              </button>
            </div>
          </form>
        </div>

        {/* Posts Feed list */}
        <div style={feedListStyle}>
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onAddPoints={onAddPoints}
                onUpdatePost={onUpdatePost}
              />
            ))
          ) : (
            <div style={emptyFeedStyle} className="spurs-card">
              <h3>No posts match your filters</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Try selecting a different category or refining your search keywords.</p>
            </div>
          )}
        </div>

        {/* Load more trigger */}
        {filteredPosts.length > 0 && (
          <div style={loadMoreContainerStyle}>
            {loadingMore ? (
              <div style={loaderRowStyle}>
                <Loader2 className="animate-spin" size={16} color="var(--fiesta-teal)" style={{ animation: 'spin 1.2s linear infinite' }} />
                <span>Loading more discussions...</span>
              </div>
            ) : (
              <button 
                className="btn-spurs" 
                onClick={handleLoadMore}
                style={{ width: '100%', fontSize: '0.85rem' }}
              >
                Load Older Posts
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

/* Page styles */
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%'
};

const subHeaderTextStyle = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  fontWeight: '500'
};

const searchBarContainerStyle = {
  position: 'relative',
  width: '100%'
};

const searchIconStyle = {
  position: 'absolute',
  top: '50%',
  left: '12px',
  transform: 'translateY(-50%)',
  pointerEvents: 'none'
};

const searchInputStyle = {
  paddingLeft: '36px',
  paddingTop: '8px',
  paddingBottom: '8px',
  fontSize: '0.85rem'
};

const contentWrapperStyle = {
  padding: 'var(--spacing-md)'
};

const categoriesContainerStyle = {
  display: 'flex',
  gap: '8px',
  overflowX: 'auto',
  paddingBottom: '12px',
  scrollbarWidth: 'none',
  msOverflowStyle: 'none'
};

const composerCardStyle = {
  padding: '12px var(--spacing-md)',
  marginBottom: 'var(--spacing-md)'
};

const composerHeaderStyle = {
  display: 'flex',
  gap: '10px',
  alignItems: 'flex-start'
};

const avatarStyle = {
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  background: 'var(--bg-color)',
  border: '1px solid var(--border-color)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '0.75rem',
  fontWeight: '700',
  color: 'var(--text-secondary)'
};

const textareaStyle = {
  background: 'transparent',
  border: 'none',
  resize: 'none',
  width: '100%',
  minHeight: '60px',
  color: 'var(--text-primary)',
  fontSize: '0.88rem',
  fontFamily: 'var(--font-sans)',
  outline: 'none',
  padding: '6px 0'
};

const composerActionsRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingTop: '8px',
  borderTop: '1px solid var(--border-color)'
};

const attachmentIconsStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};

const attachmentBtnStyle = {
  background: 'transparent',
  border: 'none',
  width: '28px',
  height: '28px',
  borderRadius: '4px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'background var(--transition-speed)'
};

const feedListStyle = {
  display: 'flex',
  flexDirection: 'column'
};

const emptyFeedStyle = {
  textAlign: 'center',
  padding: '40px var(--spacing-md)',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px'
};

const inputRowStyle = {
  display: 'flex',
  gap: '6px',
  alignItems: 'center',
  background: 'var(--bg-color)',
  padding: '6px',
  borderRadius: 'var(--border-radius-sm)',
  border: '1px solid var(--border-color)'
};

const closeBtnStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--text-secondary)',
  padding: '2px'
};

const pollBuilderCardStyle = {
  background: 'var(--bg-color)',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--border-radius-sm)',
  padding: '10px',
  display: 'flex',
  flexDirection: 'column'
};

const pollBuilderHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '6px'
};

const pollBuilderTitleStyle = {
  fontSize: '0.78rem',
  fontWeight: '700',
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const pollOptionsListStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  marginBottom: '6px'
};

const optionInputRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px'
};

const removeOptionBtnStyle = {
  background: 'rgba(255, 77, 141, 0.05)',
  border: '1px solid rgba(255, 77, 141, 0.15)',
  color: 'var(--fiesta-pink)',
  borderRadius: '4px',
  width: '22px',
  height: '22px',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const addOptionBtnStyle = {
  background: 'rgba(46, 196, 199, 0.05)',
  border: '1px solid rgba(46, 196, 199, 0.15)',
  color: 'var(--fiesta-teal)',
  borderRadius: '4px',
  padding: '4px 10px',
  fontSize: '0.72rem',
  fontWeight: '600',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  width: 'fit-content'
};

const loadMoreContainerStyle = {
  display: 'flex',
  justifyContent: 'center',
  padding: '8px 0',
  marginTop: '8px'
};

const loaderRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  fontSize: '0.8rem',
  color: 'var(--text-secondary)',
  fontWeight: '600'
};

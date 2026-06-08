import React, { useState } from 'react';
import { Search, Calendar, Clock, Newspaper, ChevronRight, X, Heart, MessageSquare } from 'lucide-react';

const CATEGORIES = ["All", "Official News", "Analysis", "Community News"];

export default function News({ news, onAddPoints }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticle, setSelectedArticle] = useState(null);

  // Likes/Comments on Articles (Local simulated state)
  const [likedArticles, setLikedArticles] = useState({});
  const [articleComments, setArticleComments] = useState({
    1: [
      { id: 1, user: "SilverBlack99", text: "Best news of the off-season. Manu's wisdom is irreplaceable.", time: "1 hour ago" },
      { id: 2, user: "GoSpursGoSA", text: "Pop and Manu working together again... beautiful news.", time: "30 mins ago" }
    ]
  });
  const [newCommentText, setNewCommentText] = useState("");

  const handleOpenArticle = (article) => {
    setSelectedArticle(article);
    onAddPoints(2, 'Read news article', 'points');
  };

  const handleLikeArticle = (id) => {
    const isLiked = !likedArticles[id];
    setLikedArticles(prev => ({ ...prev, [id]: isLiked }));
    if (isLiked) {
      onAddPoints(2, 'Liked an article', 'points');
    }
  };

  const handleAddComment = (e, id) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const newComment = {
      id: Date.now(),
      user: "You (SpursFan)",
      text: newCommentText,
      time: "Just now"
    };

    setArticleComments(prev => ({
      ...prev,
      [id]: [...(prev[id] || []), newComment]
    }));
    setNewCommentText("");
    onAddPoints(5, 'Commented on article', 'points');
  };

  // Filtering Logic
  const filteredNews = news.filter(item => {
    const categoryMatches = selectedCategory === "All" || item.category === selectedCategory;
    const searchMatches = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatches && searchMatches;
  });

  const getCategoryClass = (cat) => {
    if (cat === 'Official News') return 'badge-spurs-teal';
    if (cat === 'Analysis') return 'badge-spurs-pink';
    return 'badge-spurs-orange';
  };

  return (
    <div style={containerStyle} className="animate-fade-in">
      
      {/* Sticky Header Section */}
      <div className="section-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title">Spurs Newsroom</h2>
          <span style={subHeaderTextStyle}>{filteredNews.length} articles available</span>
        </div>
        
        {/* Search Input Bar */}
        <div style={searchBarContainerStyle}>
          <Search size={16} color="var(--text-secondary)" style={searchIconStyle} />
          <input 
            type="text" 
            placeholder="Search news title, keywords, team announcements..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="spurs-input"
            style={searchInputStyle}
          />
        </div>
      </div>

      <div style={contentWrapperStyle}>
        
        {/* Category Chip Row */}
        <div style={categoryChipsStyle}>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="btn-spurs"
              style={{
                borderRadius: '9999px',
                fontSize: '0.8rem',
                padding: '6px 12px',
                backgroundColor: selectedCategory === cat ? 'var(--text-primary)' : 'transparent',
                color: selectedCategory === cat ? 'var(--bg-color)' : 'var(--text-secondary)',
                borderColor: selectedCategory === cat ? 'var(--text-primary)' : 'var(--border-color)',
                flexShrink: 0
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Horizontal News list (Bleacher Report style) */}
        <div style={newsListStyle}>
          {filteredNews.length > 0 ? (
            filteredNews.map(item => (
              <div 
                key={item.id} 
                className="spurs-card spurs-card-interactive"
                style={newsCardStyle}
                onClick={() => handleOpenArticle(item)}
              >
                <div style={cardContentBoxStyle}>
                  <div style={metaRowStyle}>
                    <span className={`badge-spurs ${getCategoryClass(item.category)}`} style={{ fontSize: '0.65rem' }}>
                      {item.category}
                    </span>
                    <div style={metaItemStyle}>
                      <Clock size={12} color="var(--text-secondary)" />
                      <span>{item.readTime}</span>
                    </div>
                    <span>{item.time}</span>
                  </div>

                  <h3 style={titleStyle}>{item.title}</h3>
                  <p style={summaryStyle}>{item.summary}</p>
                </div>
                
                <div style={imageWrapperStyle}>
                  <img src={item.image} alt={item.title} style={imageStyle} />
                </div>
              </div>
            ))
          ) : (
            <div style={emptyStateStyle} className="spurs-card">
              <Newspaper size={36} color="var(--text-secondary)" />
              <h4>No news articles match your filter</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Try selecting a different tab or checking your search spelling.</p>
            </div>
          )}
        </div>

      </div>

      {/* Modern readable Article Reader Modal */}
      {selectedArticle && (
        <div style={modalOverlayStyle}>
          <div style={modalCardStyle} className="animate-fade-in">
            
            <div style={modalHeaderStyle}>
              <span className={`badge-spurs ${getCategoryClass(selectedArticle.category)}`}>
                {selectedArticle.category}
              </span>
              <button style={closeBtnStyle} onClick={() => setSelectedArticle(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={modalBodyStyle}>
              <h1 style={modalTitleStyle}>{selectedArticle.title}</h1>
              
              <div style={modalMetaRowStyle}>
                <div style={metaItemStyle}>
                  <Calendar size={13} color="var(--text-secondary)" />
                  <span>{selectedArticle.time}</span>
                </div>
                <div style={metaItemStyle}>
                  <Clock size={13} color="var(--text-secondary)" />
                  <span>{selectedArticle.readTime}</span>
                </div>
                <span style={authorTextStyle}>By SpursVerse staff</span>
              </div>

              <div style={modalImageContainerStyle}>
                <img src={selectedArticle.image} alt={selectedArticle.title} style={modalImageStyle} />
              </div>

              {/* Clean paragraph layouts */}
              <div style={articleBodyTextContainerStyle}>
                <p>
                  <strong>SAN ANTONIO — </strong> The energy surrounding the San Antonio Spurs organization continues to build as details solidify regarding this announcement. In a media session at the team's training facility earlier today, executives expressed strong confidence that this development aligns perfectly with the franchise's long-term vision of cultural excellence and player progression.
                </p>
                
                <blockquote style={quoteStyle}>
                  <div style={quoteFiestaIndicatorStyle} />
                  <div>
                    <p style={{ fontStyle: 'italic', color: '#FFFFFF', fontSize: '0.95rem' }}>
                      "The standard has always been high in San Antonio. These steps reinforce our commitment to giving our squad and our incredible fan community everything necessary to compete at the highest level."
                    </p>
                    <span style={quoteAuthorStyle}>— Gregg Popovich, Head Coach</span>
                  </div>
                </blockquote>

                <p>
                  Fans are already voicing massive enthusiasm on social platforms. Community organizers have announced multiple watch parties and events celebrating the updates, with local businesses stepping up to offer game-day promotions and discounts to celebrate.
                </p>
              </div>

              {/* Comments and Engagement section */}
              <div style={engagementSectionStyle}>
                <div style={engagementTitleRowStyle}>
                  <button 
                    onClick={() => handleLikeArticle(selectedArticle.id)}
                    style={{
                      ...likeBtnStyle,
                      color: likedArticles[selectedArticle.id] ? 'var(--fiesta-pink)' : 'var(--text-secondary)',
                      borderColor: likedArticles[selectedArticle.id] ? 'var(--fiesta-pink)' : 'var(--border-color)'
                    }}
                    className="right-widget-interactive"
                  >
                    <Heart size={15} style={{ fill: likedArticles[selectedArticle.id] ? 'var(--fiesta-pink)' : 'none' }} />
                    <span>{likedArticles[selectedArticle.id] ? 15 : 14} Likes</span>
                  </button>

                  <div style={commentHeaderStyle}>
                    <MessageSquare size={16} color="var(--text-secondary)" />
                    <span>Comments ({ (articleComments[selectedArticle.id] || []).length })</span>
                  </div>
                </div>

                <div style={commentListStyle}>
                  {(articleComments[selectedArticle.id] || []).map(comment => (
                    <div key={comment.id} style={commentItemStyle}>
                      <div style={commentUserStyle}>{comment.user}</div>
                      <div style={commentTextStyle}>{comment.text}</div>
                      <div style={commentTimeStyle}>{comment.time}</div>
                    </div>
                  ))}
                  {(!articleComments[selectedArticle.id] || articleComments[selectedArticle.id].length === 0) && (
                    <div style={emptyCommentsStyle}>No comments yet. Start the conversation!</div>
                  )}
                </div>

                <form onSubmit={(e) => handleAddComment(e, selectedArticle.id)} style={commentFormStyle}>
                  <input 
                    type="text" 
                    placeholder="Write a response..." 
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    className="spurs-input"
                    style={{ fontSize: '0.82rem' }}
                  />
                  <button type="submit" className="btn-spurs btn-spurs-primary" style={{ padding: '6px 12px' }}>Publish</button>
                </form>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Local Styles in variables matching Bleacher Report/Medium layout rules */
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

const categoryChipsStyle = {
  display: 'flex',
  gap: '8px',
  overflowX: 'auto',
  paddingBottom: '12px',
  scrollbarWidth: 'none'
};

const newsListStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const newsCardStyle = {
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'space-between',
  gap: '16px',
  padding: '16px',
  alignItems: 'stretch',
  marginBottom: 0
};

const cardContentBoxStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  flexGrow: 1
};

const metaRowStyle = {
  display: 'flex',
  gap: '12px',
  fontSize: '0.75rem',
  color: 'var(--text-secondary)',
  alignItems: 'center'
};

const metaItemStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px'
};

const titleStyle = {
  fontSize: '1.05rem',
  fontWeight: '800',
  fontFamily: 'var(--font-display)',
  color: 'var(--text-primary)',
  lineHeight: '1.3'
};

const summaryStyle = {
  fontSize: '0.82rem',
  color: 'var(--text-secondary)',
  lineHeight: '1.5',
  overflow: 'hidden',
  display: '-webkit-box',
  WebkitLineClamp: '2',
  WebkitBoxOrient: 'vertical'
};

const imageWrapperStyle = {
  width: '110px',
  height: '100px',
  borderRadius: 'var(--border-radius-sm)',
  overflow: 'hidden',
  flexShrink: 0
};

const imageStyle = {
  width: '100%',
  height: '100%',
  objectFit: 'cover'
};

const emptyStateStyle = {
  textAlign: 'center',
  padding: '40px var(--spacing-md)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '10px'
};

/* modal styling variables */
const modalOverlayStyle = {
  position: 'fixed',
  top: '0',
  left: '0',
  right: '0',
  bottom: '0',
  background: 'rgba(0, 0, 0, 0.8)',
  backdropFilter: 'blur(4px)',
  zIndex: 9999,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px'
};

const modalCardStyle = {
  background: 'var(--surface-color)',
  border: '1px solid var(--border-color)',
  width: '100%',
  maxWidth: '700px',
  maxHeight: '90vh',
  overflowY: 'auto',
  borderRadius: 'var(--border-radius-lg)',
  padding: '24px',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)'
};

const modalHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingBottom: '12px',
  borderBottom: '1px solid var(--border-color)'
};

const closeBtnStyle = {
  background: 'rgba(255, 255, 255, 0.03)',
  border: '1px solid var(--border-color)',
  width: '28px',
  height: '28px',
  borderRadius: '50%',
  color: 'var(--text-primary)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background var(--transition-speed)'
};

const modalBodyStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
  marginTop: '16px'
};

const modalTitleStyle = {
  fontSize: '1.6rem',
  fontFamily: 'var(--font-display)',
  lineHeight: '1.25',
  color: 'var(--text-primary)'
};

const modalMetaRowStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '14px',
  fontSize: '0.8rem',
  color: 'var(--text-secondary)',
  alignItems: 'center',
  borderBottom: '1px solid var(--border-color)',
  paddingBottom: '12px'
};

const authorTextStyle = {
  color: 'var(--text-primary)',
  fontWeight: '600'
};

const modalImageContainerStyle = {
  width: '100%',
  maxHeight: '320px',
  borderRadius: 'var(--border-radius-md)',
  overflow: 'hidden',
  border: '1px solid var(--border-color)'
};

const modalImageStyle = {
  width: '100%',
  height: '100%',
  objectFit: 'cover'
};

const articleBodyTextContainerStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  lineHeight: '1.6',
  fontSize: '0.92rem',
  color: 'var(--text-primary)'
};

const quoteStyle = {
  display: 'flex',
  gap: '12px',
  background: 'var(--bg-color)',
  padding: '12px 16px',
  borderRadius: 'var(--border-radius-sm)',
  margin: '8px 0',
  border: '1px solid var(--border-color)'
};

const quoteFiestaIndicatorStyle = {
  width: '4px',
  background: 'linear-gradient(180deg, var(--fiesta-pink) 0%, var(--fiesta-teal) 50%, var(--fiesta-orange) 100%)',
  borderRadius: '4px',
  flexShrink: 0
};

const quoteAuthorStyle = {
  fontSize: '0.78rem',
  fontWeight: '600',
  color: 'var(--text-secondary)',
  marginTop: '4px',
  display: 'block'
};

/* Engagement section styles */
const engagementSectionStyle = {
  marginTop: '20px',
  borderTop: '1px solid var(--border-color)',
  paddingTop: '16px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const engagementTitleRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '10px'
};

const likeBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  background: 'rgba(255, 255, 255, 0.01)',
  border: '1px solid var(--border-color)',
  padding: '6px 12px',
  borderRadius: 'var(--border-radius-sm)',
  fontSize: '0.8rem',
  fontWeight: '600',
  cursor: 'pointer',
  width: 'fit-content',
  transition: 'all var(--transition-speed)'
};

const commentHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '0.8rem',
  fontWeight: '700',
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const commentListStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  maxHeight: '160px',
  overflowY: 'auto'
};

const commentItemStyle = {
  background: 'rgba(255, 255, 255, 0.01)',
  border: '1px solid var(--border-color)',
  padding: '8px 12px',
  borderRadius: 'var(--border-radius-sm)',
  fontSize: '0.82rem',
  position: 'relative'
};

const commentUserStyle = {
  fontWeight: '700',
  color: 'var(--text-primary)',
  marginBottom: '2px'
};

const commentTextStyle = {
  color: 'var(--text-secondary)'
};

const commentTimeStyle = {
  fontSize: '0.68rem',
  color: 'var(--text-secondary)',
  position: 'absolute',
  top: '8px',
  right: '12px'
};

const emptyCommentsStyle = {
  fontSize: '0.76rem',
  color: 'var(--text-secondary)',
  fontStyle: 'italic',
  padding: '6px 0'
};

const commentFormStyle = {
  display: 'flex',
  gap: '8px',
  marginTop: '4px'
};

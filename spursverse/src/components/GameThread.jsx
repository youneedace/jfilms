import React, { useState, useEffect, useRef } from 'react';
import { Send, Tv, Users, Award, BarChart3, Clock, MapPin } from 'lucide-react';

export default function GameThread({ game, onAddPoints, onUpdateGame }) {
  const [chatMessages, setChatMessages] = useState([
    { id: 1, user: "AlamoCoyote", text: "Lineup is locked in. Ready to shock the Lakers tonight!", time: "7:20 PM", color: "#FF4D8D" },
    { id: 2, user: "SpursClassics", text: "Vassell warmups looking smooth. Hope his midrange is hitting.", time: "7:22 PM", color: "#A0A3A8" },
    { id: 3, user: "WembyGod", text: "Wemby blocking 6 shots minimum. Put it in the books.", time: "7:23 PM", color: "#2EC4C7" }
  ]);
  const [userChatText, setUserChatText] = useState('');
  const chatEndRef = useRef(null);

  // Simulated live chat stream adding new messages periodically
  useEffect(() => {
    if (game.status !== 'UPCOMING') return;

    const fanPhrases = [
      { user: "SA_TacoFan", text: "FREE TACOS ARE ON THE LINE BOYS! Let's score 105!", color: "#FF8A00" },
      { user: "SochanDefense", text: "Jeremy is locking down their best player tonight, watch.", color: "#FF4D8D" },
      { user: "FrostBankNoise", text: "Frost Bank Center is absolutely rocking right now!", color: "#2EC4C7" },
      { user: "SpursNation99", text: "WEMBY WITH THE DEEP THREE!! ARE YOU KIDDING ME?! 👽🔥", color: "#A0A3A8" },
      { user: "CoachPopIns", text: "Pop looks hyped. Timeout execution was beautiful.", color: "#FF8A00" },
      { user: "SilverBlack210", text: "Defense to offense transition has been key for this lead.", color: "#2EC4C7" },
      { user: "WembyBlockParty", text: "ANOTHER BLOCK!! THAT IS 4 FOR WEMBY!", color: "#FF4D8D" }
    ];

    let count = 0;
    const interval = setInterval(() => {
      const phrase = fanPhrases[count % fanPhrases.length];
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      setChatMessages(prev => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          user: phrase.user,
          text: phrase.text,
          time: timeStr,
          color: phrase.color
        }
      ]);
      count++;
    }, 5000);

    return () => clearInterval(interval);
  }, [game.status]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!userChatText.trim()) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setChatMessages(prev => [
      ...prev,
      {
        id: Date.now(),
        user: "You (SpursFan)",
        text: userChatText,
        time: timeStr,
        color: "var(--fiesta-teal)"
      }
    ]);
    setUserChatText('');
    onAddPoints(5, 'Participated in live chat', 'points');
  };

  const handlePredictWin = (prediction) => {
    if (game.predictions.userVotedWin !== null) return;
    
    const updatedGame = {
      ...game,
      predictions: {
        ...game.predictions,
        userVotedWin: prediction,
        spursWinPercent: prediction === 'SPURS' 
          ? Math.min(game.predictions.spursWinPercent + 1, 100) 
          : Math.max(game.predictions.spursWinPercent - 1, 0)
      }
    };
    onUpdateGame(updatedGame);
    onAddPoints(5, 'Submitted game winner prediction', 'points');
  };

  const handlePredictBlocks = (prediction) => {
    if (game.predictions.userVotedBlocks !== null) return;

    const updatedGame = {
      ...game,
      predictions: {
        ...game.predictions,
        userVotedBlocks: prediction
      }
    };
    onUpdateGame(updatedGame);
    onAddPoints(5, 'Submitted stat Over/Under prediction', 'points');
  };

  const handleMvpVote = (candidateName) => {
    if (game.mvpVoting.userVotedCandidate !== null) return;

    const updatedCandidates = game.mvpVoting.candidates.map(c => {
      if (c.name === candidateName) {
        return { ...c, votes: c.votes + 1 };
      }
      return c;
    });

    const updatedGame = {
      ...game,
      mvpVoting: {
        candidates: updatedCandidates,
        userVotedCandidate: candidateName
      }
    };
    onUpdateGame(updatedGame);
    onAddPoints(10, 'Voted for Game MVP', 'achievement');
  };

  const getMvpTotalVotes = () => {
    return game.mvpVoting.candidates.reduce((sum, c) => sum + c.votes, 0);
  };

  const getCandidatePercent = (votes) => {
    const total = getMvpTotalVotes();
    if (total === 0) return 0;
    return Math.round((votes / total) * 100);
  };

  if (game.status === 'FINISHED') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }} className="animate-fade-in">
        
        <div className="section-header">
          <h2 className="section-title">Match Archive</h2>
          <span style={subHeaderTextStyle}>Final Score</span>
        </div>

        <div style={{ padding: 'var(--spacing-md)' }}>
          <div className="spurs-card" style={finishedCardStyle}>
            <div style={finishedMetaRowStyle}>
              <span className="badge-spurs">FINISHED</span>
              <span style={finishedDateStyle}>{game.date} • {game.arena.split(',')[0]}</span>
            </div>

            <div style={scoreBoxStyle}>
              <div style={teamScoreStyle}>
                <span style={scoreTeamNameStyle}>SPURS</span>
                <span style={scoreTextStyle}>{game.score.spurs}</span>
              </div>
              <div style={scoreDividerStyle}>-</div>
              <div style={teamScoreStyle}>
                <span style={scoreTeamNameStyle}>{game.opponent.toUpperCase()}</span>
                <span style={scoreTextStyle}>{game.score.opponent}</span>
              </div>
            </div>

            <div style={winBannerStyle}>
              <span style={winBannerTextStyle}>
                {game.isWin ? "🎉 SPURS DEFEND HOME COURT!" : `${game.opponent} claim the win`}
              </span>
            </div>

            <div style={highlightSectionStyle}>
              <div style={highlightTitleStyle}>
                <Award size={15} color="var(--fiesta-teal)" />
                <span style={{ fontWeight: '700' }}>Game MVP: {game.mvp}</span>
              </div>
              <p style={highlightDescStyle}>{game.highlights}</p>
            </div>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }} className="animate-fade-in">
      
      {/* Sticky Header Section */}
      <div className="section-header">
        <h2 className="section-title">Game Center</h2>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.78rem', color: 'var(--fiesta-teal)', fontWeight: '600' }}>
          <span className="live-dot-pulse" /> Live Discussion
        </div>
      </div>

      <div style={layoutGridStyle}>
        
        {/* Left Column: Live Chat Room */}
        <div className="spurs-card" style={chatCardStyle}>
          <div style={chatHeaderContainerStyle}>
            <div style={chatTitleRowStyle}>
              <Users size={14} color="var(--text-secondary)" />
              <h3 style={chatTitleStyle}>Lobby Chat</h3>
            </div>
            <span style={activeFansStyle}>1.2k online</span>
          </div>

          {/* Chat message history list */}
          <div style={chatStreamStyle}>
            {chatMessages.map((msg) => (
              <div key={msg.id} style={chatMsgStyle}>
                <span style={{ ...chatUserStyle, color: msg.color }}>{msg.user}</span>
                <span style={chatMsgTextStyle}>{msg.text}</span>
                <span style={chatTimeStyle}>{msg.time}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Message form */}
          <form onSubmit={handleSendChatMessage} style={chatInputFormStyle}>
            <input 
              type="text" 
              placeholder="React to the matchup..." 
              value={userChatText}
              onChange={(e) => setUserChatText(e.target.value)}
              className="spurs-input"
              style={chatInputStyle}
            />
            <button type="submit" className="btn-spurs btn-spurs-primary" style={chatSendBtnStyle}>
              <Send size={14} />
            </button>
          </form>
        </div>

        {/* Right Column: Fan interactions and Predictions */}
        <div style={sidePanelStyle}>
          
          {/* Fan predictions widget */}
          <div className="spurs-card" style={{ marginBottom: 0 }}>
            <div style={panelHeaderStyle}>
              <BarChart3 size={15} color="var(--fiesta-orange)" />
              <h3 style={panelTitleStyle}>Fan Predictions</h3>
            </div>

            <div style={predictionBoxStyle}>
              <div style={predictionQuestionStyle}>1. Who wins tonight's match?</div>
              <div style={predictionBtnRowStyle}>
                <button 
                  onClick={() => handlePredictWin('SPURS')}
                  disabled={game.predictions.userVotedWin !== null}
                  style={{
                    ...predictionBtnStyle,
                    borderColor: game.predictions.userVotedWin === 'SPURS' ? 'var(--fiesta-teal)' : 'var(--border-color)',
                    backgroundColor: game.predictions.userVotedWin === 'SPURS' ? 'rgba(46, 196, 199, 0.05)' : 'transparent',
                    color: game.predictions.userVotedWin === 'SPURS' ? 'var(--fiesta-teal)' : 'var(--text-primary)'
                  }}
                  className="predict-btn"
                >
                  Spurs
                </button>
                <button 
                  onClick={() => handlePredictWin('OPPONENT')}
                  disabled={game.predictions.userVotedWin !== null}
                  style={{
                    ...predictionBtnStyle,
                    borderColor: game.predictions.userVotedWin === 'OPPONENT' ? 'var(--fiesta-pink)' : 'var(--border-color)',
                    backgroundColor: game.predictions.userVotedWin === 'OPPONENT' ? 'rgba(255, 77, 141, 0.05)' : 'transparent',
                    color: game.predictions.userVotedWin === 'OPPONENT' ? 'var(--fiesta-pink)' : 'var(--text-primary)'
                  }}
                  className="predict-btn"
                >
                  Lakers
                </button>
              </div>
              {game.predictions.userVotedWin && (
                <div style={pollResultSummaryStyle}>
                  📊 Spurs Win Percent: {game.predictions.spursWinPercent}%
                </div>
              )}
            </div>

            <div style={{ ...predictionBoxStyle, border: 'none', paddingBottom: 0 }}>
              <div style={predictionQuestionStyle}>2. Wemby blocks Over/Under 4.5?</div>
              <div style={predictionBtnRowStyle}>
                <button 
                  onClick={() => handlePredictBlocks('OVER')}
                  disabled={game.predictions.userVotedBlocks !== null}
                  style={{
                    ...predictionBtnStyle,
                    borderColor: game.predictions.userVotedBlocks === 'OVER' ? 'var(--fiesta-teal)' : 'var(--border-color)',
                    backgroundColor: game.predictions.userVotedBlocks === 'OVER' ? 'rgba(46, 196, 199, 0.05)' : 'transparent',
                    color: game.predictions.userVotedBlocks === 'OVER' ? 'var(--fiesta-teal)' : 'var(--text-primary)'
                  }}
                  className="predict-btn"
                >
                  Over (5+)
                </button>
                <button 
                  onClick={() => handlePredictBlocks('UNDER')}
                  disabled={game.predictions.userVotedBlocks !== null}
                  style={{
                    ...predictionBtnStyle,
                    borderColor: game.predictions.userVotedBlocks === 'UNDER' ? 'var(--fiesta-pink)' : 'var(--border-color)',
                    backgroundColor: game.predictions.userVotedBlocks === 'UNDER' ? 'rgba(255, 77, 141, 0.05)' : 'transparent',
                    color: game.predictions.userVotedBlocks === 'UNDER' ? 'var(--fiesta-pink)' : 'var(--text-primary)'
                  }}
                  className="predict-btn"
                >
                  Under (4-)
                </button>
              </div>
              {game.predictions.userVotedBlocks && (
                <div style={pollResultSummaryStyle}>
                  ✅ Prediction locked in!
                </div>
              )}
            </div>
          </div>

          {/* Live MVP Candidate Voting */}
          <div className="spurs-card" style={{ marginBottom: 0 }}>
            <div style={panelHeaderStyle}>
              <Award size={15} color="var(--fiesta-pink)" />
              <h3 style={panelTitleStyle}>Live MVP Voting</h3>
            </div>
            
            <div style={mvpOptionListStyle}>
              {game.mvpVoting.candidates.map((c) => {
                const voted = game.mvpVoting.userVotedCandidate !== null;
                const hasUserVotedThis = game.mvpVoting.userVotedCandidate === c.name;
                const percent = getCandidatePercent(c.votes);

                return (
                  <button
                    key={c.name}
                    onClick={() => handleMvpVote(c.name)}
                    disabled={voted}
                    style={{
                      ...mvpVoteBtnStyle,
                      borderColor: hasUserVotedThis ? 'var(--fiesta-teal)' : 'var(--border-color)',
                      backgroundColor: hasUserVotedThis ? 'rgba(46, 196, 199, 0.03)' : 'rgba(255, 255, 255, 0.01)'
                    }}
                    className="poll-option-item"
                  >
                    {voted && (
                      <div 
                        style={{
                          ...mvpVoteProgressStyle,
                          width: `${percent}%`,
                          backgroundColor: hasUserVotedThis ? 'rgba(46, 196, 199, 0.08)' : 'rgba(255, 255, 255, 0.03)'
                        }}
                      />
                    )}
                    <span style={mvpNameTextStyle}>{c.name}</span>
                    {voted && <span style={mvpVotesTextStyle}>{percent}% ({c.votes})</span>}
                  </button>
                );
              })}
            </div>
            <div style={mvpTotalStyle}>{getMvpTotalVotes()} votes submitted</div>
          </div>

        </div>

      </div>
    </div>
  );
}

/* Local components styling variables */
const layoutGridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: 'var(--spacing-md)',
  padding: 'var(--spacing-md)',
  width: '100%'
};

const chatCardStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  minHeight: '380px',
  marginBottom: 0
};

const chatHeaderContainerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingBottom: '8px',
  borderBottom: '1px solid var(--border-color)'
};

const chatTitleRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px'
};

const chatTitleStyle = {
  fontSize: '0.85rem',
  fontWeight: '700',
  color: 'var(--text-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const activeFansStyle = {
  fontSize: '0.72rem',
  color: 'var(--text-secondary)',
  fontWeight: '500'
};

const chatStreamStyle = {
  height: '240px',
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  paddingRight: '4px'
};

const chatMsgStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  fontSize: '0.82rem',
  lineHeight: '1.4'
};

const chatUserStyle = {
  fontWeight: '700',
  fontSize: '0.8rem',
  whiteSpace: 'nowrap'
};

const chatMsgTextStyle = {
  color: '#ECECF1',
  flexGrow: 1,
  wordBreak: 'break-word'
};

const chatTimeStyle = {
  fontSize: '0.68rem',
  color: 'var(--text-secondary)',
  marginLeft: 'auto'
};

const chatInputFormStyle = {
  display: 'flex',
  gap: '8px',
  borderTop: '1px solid var(--border-color)',
  paddingTop: '8px'
};

const chatInputStyle = {
  fontSize: '0.82rem',
  padding: '8px 12px'
};

const chatSendBtnStyle = {
  padding: '8px 12px',
  borderRadius: 'var(--border-radius-sm)',
  flexShrink: 0
};

const sidePanelStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-md)'
};

const panelHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  borderBottom: '1px solid var(--border-color)',
  paddingBottom: '8px',
  marginBottom: '10px'
};

const panelTitleStyle = {
  fontSize: '0.85rem',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-primary)'
};

const predictionBoxStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  borderBottom: '1px solid var(--border-color)',
  paddingBottom: '12px',
  marginBottom: '8px'
};

const predictionQuestionStyle = {
  fontSize: '0.8rem',
  fontWeight: '600',
  color: 'var(--text-secondary)'
};

const predictionBtnRowStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '8px'
};

const predictionBtnStyle = {
  padding: '6px 12px',
  borderRadius: 'var(--border-radius-sm)',
  fontSize: '0.78rem',
  fontWeight: '700',
  cursor: 'pointer',
  transition: 'all var(--transition-speed)',
  border: '1px solid var(--border-color)',
  background: 'transparent'
};

const pollResultSummaryStyle = {
  fontSize: '0.72rem',
  color: 'var(--fiesta-teal)',
  fontWeight: '600'
};

const mvpOptionListStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px'
};

const mvpVoteBtnStyle = {
  position: 'relative',
  border: '1px solid var(--border-color)',
  padding: '8px 12px',
  borderRadius: 'var(--border-radius-sm)',
  fontSize: '0.78rem',
  color: 'var(--text-primary)',
  fontWeight: '600',
  textAlign: 'left',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  overflow: 'hidden',
  width: '100%',
  fontFamily: 'var(--font-sans)',
  transition: 'border-color var(--transition-speed)',
  background: 'transparent'
};

const mvpVoteProgressStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  height: '100%',
  transition: 'width 0.4s ease',
  zIndex: 0
};

const mvpNameTextStyle = {
  position: 'relative',
  zIndex: 1
};

const mvpVotesTextStyle = {
  position: 'relative',
  zIndex: 1,
  fontSize: '0.75rem',
  color: 'var(--text-secondary)',
  fontWeight: '700'
};

const mvpTotalStyle = {
  fontSize: '0.68rem',
  color: 'var(--text-secondary)',
  textAlign: 'center',
  marginTop: '4px'
};

/* Finished matchup styling variables */
const finishedCardStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const finishedMetaRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingBottom: '8px',
  borderBottom: '1px solid var(--border-color)'
};

const finishedDateStyle = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  fontWeight: '500'
};

const scoreBoxStyle = {
  display: 'flex',
  justifyContent: 'space-around',
  alignItems: 'center',
  padding: '16px 0',
  background: 'var(--bg-color)',
  borderRadius: 'var(--border-radius-sm)',
  border: '1px solid var(--border-color)'
};

const teamScoreStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '4px'
};

const scoreTeamNameStyle = {
  fontSize: '0.85rem',
  fontWeight: '700',
  color: 'var(--text-secondary)',
  fontFamily: 'var(--font-display)',
  letterSpacing: '0.05em'
};

const scoreTextStyle = {
  fontSize: '2rem',
  fontWeight: '900',
  fontFamily: 'var(--font-display)',
  color: 'var(--text-primary)'
};

const scoreDividerStyle = {
  fontSize: '1.4rem',
  fontWeight: '800',
  color: 'var(--border-color)'
};

const winBannerStyle = {
  background: 'rgba(46, 196, 199, 0.05)',
  border: '1px solid rgba(46, 196, 199, 0.15)',
  padding: '8px',
  borderRadius: 'var(--border-radius-sm)',
  textAlign: 'center'
};

const winBannerTextStyle = {
  fontSize: '0.82rem',
  fontWeight: '700',
  color: 'var(--fiesta-teal)'
};

const highlightSectionStyle = {
  padding: '12px',
  background: 'rgba(255, 255, 255, 0.01)',
  borderRadius: 'var(--border-radius-sm)',
  border: '1px solid var(--border-color)',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px'
};

const highlightTitleStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '0.82rem',
  color: 'var(--text-primary)'
};

const highlightDescStyle = {
  fontSize: '0.8rem',
  color: 'var(--text-secondary)',
  lineHeight: '1.45'
};

const subHeaderTextStyle = {
  fontSize: '0.78rem',
  color: 'var(--text-secondary)',
  fontWeight: '500'
};

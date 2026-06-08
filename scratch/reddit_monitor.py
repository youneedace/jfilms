import time
import sys
import os

# To run this script, you will need to install PRAW:
# pip install praw

try:
    import praw
except ImportError:
    print("Error: The 'praw' library is required to monitor Reddit.")
    print("Please run: pip install praw")
    sys.exit(1)

# Reddit API Credentials
# Get these by creating an app at https://www.reddit.com/prefs/apps/
# Select "script" type when creating the app.
CLIENT_ID = "YOUR_REDDIT_CLIENT_ID"
CLIENT_SECRET = "YOUR_REDDIT_CLIENT_SECRET"
USER_AGENT = "JFilmsMonitor v1.0 by /u/yourusername"

# Keywords to monitor for potential promotion opportunities
KEYWORDS = [
    "flixtor server full",
    "flixtor alternative",
    "watch movies free",
    "free movie streaming site",
    "movie site no ads"
]

def monitor_reddit():
    if CLIENT_ID == "YOUR_REDDIT_CLIENT_ID":
        print("Warning: Please configure your CLIENT_ID and CLIENT_SECRET in the script.")
        print("Get credentials from: https://www.reddit.com/prefs/apps/")
        sys.exit(1)

    reddit = praw.Reddit(
        client_id=CLIENT_ID,
        client_secret=CLIENT_SECRET,
        user_agent=USER_AGENT
    )

    print(f"Starting Reddit monitor for keywords: {', '.join(KEYWORDS)}")
    print("Scanning new posts across Reddit. Links will print below when found...\n")

    # Scans new submissions in r/all in real-time
    try:
        for submission in reddit.subreddit("all").stream.submissions(skip_existing=True):
            title = submission.title.lower()
            selftext = submission.selftext.lower()
            
            for keyword in KEYWORDS:
                if keyword in title or keyword in selftext:
                    print("-" * 50)
                    print(f"[FOUND MATCH] Keyword: '{keyword}'")
                    print(f"Title: {submission.title}")
                    print(f"Subreddit: r/{submission.subreddit.display_name}")
                    print(f"Link: https://reddit.com{submission.permalink}")
                    print("-" * 50)
                    break
    except KeyboardInterrupt:
        print("\nStopping monitor.")
    except Exception as e:
        print(f"Error during scan: {e}")

if __name__ == "__main__":
    monitor_reddit()

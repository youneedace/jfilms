import os
import time
import random
import logging
from dotenv import load_dotenv
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.keys import Keys

# Load environment variables from .env file
load_dotenv()

# --- CONFIGURATION ---
LOG_FILE = "bot_log.txt"
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[logging.FileHandler(LOG_FILE), logging.StreamHandler()]
)

# Login credentials loaded from .env
REDDIT_USERNAME = os.getenv("REDDIT_USERNAME")
REDDIT_PASSWORD = os.getenv("REDDIT_PASSWORD")

TARGET_SUBREDDIT = "PiratingWebsites"
POST_INTERVAL_SECONDS = 110  # 1 minute and 50 seconds

# Semantic variations of the post title to prevent spam/duplicate filter removals
POST_TITLE_VARIATIONS = [
    "Best pirateing site look at profile no ads or popups",
    "Top tier movie site (no ads or popups) - check my profile",
    "No ads or popups movie site - links on my profile",
    "Check out my profile for the best ad-free streaming site",
    "Ultimate ad-free streaming website - check profile for link",
    "Looking for a good movie website with zero ads? Look at my profile",
    "Best streaming service without popup ads - check my bio/profile",
    "Zero ads, zero popups movie site. Link in profile",
    "Check profile - premium movie site with no annoying ads",
    "Great streaming site with no popups or ads. Check profile info",
    "Finally a streaming site with no ads or popups (profile link)",
    "Tired of ads and popups? Best movie site link in my profile"
]
# --- END CONFIGURATION ---

def check_logged_in(driver):
    """Check if the session is already authenticated"""
    user_selectors = [
        (By.CSS_SELECTOR, "[data-testid='user-button']"),
        (By.CSS_SELECTOR, "faceplate-tracker[source='user_menu']"),
        (By.CSS_SELECTOR, "shreddit-app[user-logged-in='true']"),
    ]
    for selector in user_selectors:
        try:
            if driver.find_elements(*selector):
                return True
        except:
            continue
    return False

def login_to_reddit(driver, username, password):
    """Log in to Reddit using username and password via Shadow DOM traversal if not already logged in"""
    logging.info("Checking session authentication status...")
    driver.get("https://www.reddit.com/")
    time.sleep(5)
    
    if check_logged_in(driver):
        logging.info("Already logged in via Chrome profile session!")
        return True
        
    if not username or not password:
        logging.error("Username or password not found in environment variables.")
        return False
        
    logging.info("Not logged in. Navigating to Reddit login page...")
    driver.get("https://www.reddit.com/login/")
    
    wait = WebDriverWait(driver, 15)
    time.sleep(5)  # Let dynamic elements load fully
    
    try:
        # 1. Enter Username in Shadow DOM
        logging.info("Entering username into faceplate input shadow root...")
        driver.execute_script("""
            const usernameInput = document.querySelector('#login-username').shadowRoot.querySelector('input');
            usernameInput.focus();
            usernameInput.value = arguments[0];
            usernameInput.dispatchEvent(new Event('input', { bubbles: true }));
            usernameInput.dispatchEvent(new Event('change', { bubbles: true }));
            usernameInput.blur();
        """, username)
        
        # 2. Enter Password in Shadow DOM
        logging.info("Entering password into faceplate input shadow root...")
        driver.execute_script("""
            const passwordInput = document.querySelector('#login-password').shadowRoot.querySelector('input');
            passwordInput.focus();
            passwordInput.value = arguments[0];
            passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
            passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
            passwordInput.blur();
        """, password)
        
        time.sleep(3)  # Wait briefly for UI events to trigger form validity
        
        # 3. Locate & Click Log In Button
        logging.info("Looking for login button...")
        login_button = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button.login")))
        
        # Check if button remains disabled
        is_disabled = login_button.get_attribute('disabled')
        if is_disabled and is_disabled != 'false':
            logging.warning("Login button is still disabled. Attempting native Selenium fallback inside shadow root...")
            
            # Fallback: Enter keys directly to the inputs using Selenium 4 shadow DOM helper
            try:
                username_host = driver.find_element(By.ID, "login-username")
                username_el = username_host.shadow_root.find_element(By.CSS_SELECTOR, "input")
                username_el.clear()
                username_el.send_keys(username)
                
                password_host = driver.find_element(By.ID, "login-password")
                password_el = password_host.shadow_root.find_element(By.CSS_SELECTOR, "input")
                password_el.clear()
                password_el.send_keys(password)
                
                time.sleep(2)
            except Exception as shadow_err:
                logging.error(f"Fallback typing failed: {shadow_err}")

        # Click the button
        login_button.click()
        logging.info("Login button clicked successfully.")
        
        # Wait for login completion redirection
        time.sleep(8)
        
        # Verify success (URL redirection or user-specific elements)
        logged_in = False
        if "login" not in driver.current_url.lower() and "reddit.com" in driver.current_url:
            logged_in = True
            
        if not logged_in:
            logged_in = check_logged_in(driver)
        
        if logged_in:
            logging.info("Login verified successfully!")
            return True
        else:
            logging.error("Login verification failed - redirected URL: %s", driver.current_url)
            driver.save_screenshot("scratch/login_failure_debug.png")
            logging.info("Saved failure screenshot to scratch/login_failure_debug.png")
            return False
            
    except Exception as e:
        logging.error(f"Error during login: {e}")
        return False

def main():
    logging.info("Initializing browser driver...")
    driver = None
    try:
        options = Options()
        # options.add_argument("--headless")  # Headless disabled to avoid redirection loops & bot challenges
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("window-size=1280,1000")
        options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        
        # Use persistent Chrome profile to maintain session across executions
        profile_path = os.path.abspath("chrome_profile")
        options.add_argument(f"--user-data-dir={profile_path}")
        logging.info("Using persistent Chrome Profile: %s", profile_path)
        
        # Evasion settings to prevent bot detection
        options.add_experimental_option("excludeSwitches", ["enable-automation"])
        options.add_experimental_option('useAutomationExtension', False)
        
        service = Service(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=options)
        
        # Disable navigator.webdriver
        driver.execute_cdp_cmd("Page.addScriptToEvaluateOnNewDocument", {
            "source": "Object.defineProperty(navigator, 'webdriver', {get: () => undefined})"
        })
        
        logging.info("Browser started.")
        
        if not login_to_reddit(driver, REDDIT_USERNAME, REDDIT_PASSWORD):
            raise Exception("Failed to log in to Reddit. Please verify credentials.")
        
        logging.info("Navigating to Reddit homepage...")
        driver.get("https://www.reddit.com/")
        time.sleep(3)

        logging.info("Starting post loop.")

        # Track index/list of titles to rotate sequentially so we do not post the same one twice in a row
        last_index = -1

        while True:
            try:
                # Rotate post titles to prevent spam filter triggers
                available_indices = [i for i in range(len(POST_TITLE_VARIATIONS)) if i != last_index]
                chosen_index = random.choice(available_indices)
                current_title = POST_TITLE_VARIATIONS[chosen_index]
                last_index = chosen_index
                
                submit_url = f"https://www.reddit.com/r/{TARGET_SUBREDDIT}/submit"
                logging.info("Navigating to submit page: %s", submit_url)
                driver.get(submit_url)
                
                wait = WebDriverWait(driver, 15)
                time.sleep(6)  # Let composer load completely

                # --- Locate & enter title via Shadow DOM ---
                logging.info("Looking for the title input host element...")
                title_host = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "faceplate-textarea-input[name='title']")))
                title_input = title_host.shadow_root.find_element(By.CSS_SELECTOR, "#innerTextArea")
                
                logging.info("Pasting title text natively: '%s'", current_title)
                title_input.click()
                title_input.clear()
                title_input.send_keys(current_title)
                time.sleep(3)

                # Verification of entered text
                pasted_text = title_input.get_attribute('value') or title_input.text
                if current_title in pasted_text:
                    logging.info("Verification successful - title entered correctly.")
                else:
                    logging.warning(f"Verification mismatch (found: '{pasted_text}'). Retrying fallback typing...")
                    title_input.clear()
                    title_input.send_keys(current_title)
                    time.sleep(2)
                
                # Locate Post button inside host shadow root
                logging.info("Looking for the Post button host...")
                post_btn_host = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "r-post-form-submit-button#submit-post-button")))
                post_button = post_btn_host.shadow_root.find_element(By.CSS_SELECTOR, "#inner-post-submit-button")
                
                # Wait for button to be enabled
                is_disabled = post_button.get_attribute("disabled")
                start_time = time.time()
                while is_disabled is not None and is_disabled != "false":
                    if time.time() - start_time > 8:
                        logging.warning("Post button remains disabled. Attempting click anyway.")
                        break
                    time.sleep(0.5)
                    is_disabled = post_button.get_attribute("disabled")
                
                logging.info("Clicking Post button...")
                driver.execute_script("arguments[0].click();", post_button)
                
                # Check for "Your post may break these rules" check modal popup
                time.sleep(3)
                modal_buttons = driver.find_elements(By.CSS_SELECTOR, "div[slot='secondary-button'] button")
                if modal_buttons:
                    logging.info("Rule warning modal detected! Clicking 'Submit without editing'...")
                    driver.execute_script("arguments[0].click();", modal_buttons[0])
                
                time.sleep(8)
                logging.info("Post execution finished. Current URL: %s", driver.current_url)
                
            except Exception as e:
                logging.error("An error occurred during posting: %s", e, exc_info=True)

            logging.info("Sleeping for %s seconds...", POST_INTERVAL_SECONDS)
            time.sleep(POST_INTERVAL_SECONDS)
            
    except Exception as e:
        logging.critical("A fatal error occurred: %s", e, exc_info=True)
    finally:
        if driver:
            driver.quit()
        logging.info("Script finished.")

if __name__ == "__main__":
    main()

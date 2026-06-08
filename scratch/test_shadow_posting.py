import os
import time
import logging
from dotenv import load_dotenv
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

load_dotenv()

REDDIT_USERNAME = os.getenv("REDDIT_USERNAME")
REDDIT_PASSWORD = os.getenv("REDDIT_PASSWORD")

def test_shadow_posting():
    options = Options()
    # options.add_argument("--headless")  # Match user's local execution options (non-headless)
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    
    try:
        print("Logging in...")
        driver.get("https://www.reddit.com/login/")
        time.sleep(5)
        
        # Enter credentials using JavaScript + events
        driver.execute_script("""
            const usernameInput = document.querySelector('#login-username').shadowRoot.querySelector('input');
            usernameInput.focus();
            usernameInput.value = arguments[0];
            usernameInput.dispatchEvent(new Event('input', { bubbles: true }));
            usernameInput.dispatchEvent(new Event('change', { bubbles: true }));
            usernameInput.blur();
        """, REDDIT_USERNAME)
        
        driver.execute_script("""
            const passwordInput = document.querySelector('#login-password').shadowRoot.querySelector('input');
            passwordInput.focus();
            passwordInput.value = arguments[0];
            passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
            passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
            passwordInput.blur();
        """, REDDIT_PASSWORD)
        
        time.sleep(2)
        driver.find_element(By.CSS_SELECTOR, "button.login").click()
        time.sleep(7)
        
        print("Navigating to submit page...")
        driver.get("https://www.reddit.com/r/PiratingWebsites/submit")
        time.sleep(7)
        
        print("Current URL:", driver.current_url)
        
        # Locate the title host and target the inner input inside shadow root natively
        print("Locating title host...")
        title_host = driver.find_element(By.CSS_SELECTOR, "faceplate-textarea-input[name='title']")
        title_input = title_host.shadow_root.find_element(By.CSS_SELECTOR, "#innerTextArea")
        
        print("Typing title natively via send_keys...")
        title_input.click()
        title_input.clear()
        title_input.send_keys("Best pirateing site look at profile no ads or popups")
        
        time.sleep(3)
        
        # Inspect validation state
        val_state = driver.execute_script("""
            const host = document.querySelector("faceplate-textarea-input[name='title']");
            return host ? host.getAttribute('faceplate-validity') : 'not found';
        """)
        print("Title validation state after typing:", val_state)
        
        # Locate the post submit button host and target the inner button inside shadow root natively
        print("Locating Post button host...")
        post_btn_host = driver.find_element(By.CSS_SELECTOR, "r-post-form-submit-button#submit-post-button")
        post_button = post_btn_host.shadow_root.find_element(By.CSS_SELECTOR, "#inner-post-submit-button")
        
        is_disabled = post_button.get_attribute("disabled")
        print("Post button disabled state:", is_disabled)
        
        # Wait up to 5 seconds for button to be enabled
        start_time = time.time()
        while time.time() - start_time < 5:
            is_disabled = post_button.get_attribute("disabled")
            if is_disabled is None or is_disabled == "false":
                print("Post button is enabled!")
                break
            time.sleep(0.5)
            
        print("Clicking Post button...")
        post_button.click()
        
        time.sleep(6)
        print("URL after clicking Post:", driver.current_url)
        
    except Exception as e:
        print(f"Error occurred: {e}")
    finally:
        driver.quit()

if __name__ == "__main__":
    test_shadow_posting()

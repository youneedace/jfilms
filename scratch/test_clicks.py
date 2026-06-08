import os
import time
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

def test_clicks():
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    
    try:
        print("Logging in...")
        driver.get("https://www.reddit.com/login/")
        time.sleep(5)
        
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
        
        # Explicit wait for title host
        wait = WebDriverWait(driver, 15)
        print("Waiting for title host element...")
        title_host = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "faceplate-textarea-input[name='title']")))
        
        print("Entering title...")
        title_input = title_host.shadow_root.find_element(By.CSS_SELECTOR, "#innerTextArea")
        title_input.click()
        title_input.clear()
        title_input.send_keys("Best pirateing site look at profile no ads or popups")
        
        time.sleep(3)
        
        # Locate the button inside the shadow DOM
        post_btn_host = driver.find_element(By.CSS_SELECTOR, "r-post-form-submit-button#submit-post-button")
        post_button = post_btn_host.shadow_root.find_element(By.CSS_SELECTOR, "#inner-post-submit-button")
        
        print("Button disabled attr:", post_button.get_attribute("disabled"))
        
        # Let's perform a JS-forced click on the button element inside the shadow root
        print("Triggering click via JavaScript...")
        driver.execute_script("arguments[0].click();", post_button)
        
        time.sleep(6)
        print("URL after JavaScript click:", driver.current_url)
        
        # If it didn't change, try native click
        if "submit" in driver.current_url:
            print("JS click did not navigate. Trying native Selenium click on the shadow button element...")
            post_button.click()
            time.sleep(6)
            print("URL after native click:", driver.current_url)
            
    except Exception as e:
        print(f"Error: {e}")
    finally:
        driver.quit()

if __name__ == "__main__":
    test_clicks()

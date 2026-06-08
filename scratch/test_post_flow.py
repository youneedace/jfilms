import os
import time
import logging
from dotenv import load_dotenv
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
from selenium.webdriver.common.by import By

load_dotenv()

REDDIT_USERNAME = os.getenv("REDDIT_USERNAME")
REDDIT_PASSWORD = os.getenv("REDDIT_PASSWORD")

def test_post_flow():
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
        time.sleep(7)
        
        print("Current URL:", driver.current_url)
        
        # Look at the title input host and check its attributes before entering title
        validity_before = driver.execute_script("""
            const host = document.querySelector("faceplate-textarea-input[name='title']");
            if (!host) return 'Not found';
            return {
                validity: host.getAttribute('faceplate-validity'),
                value: host.getAttribute('value'),
                innerTextAreaValue: host.shadowRoot.querySelector('#innerTextArea').value
            };
        """)
        print("Title field before typing:", validity_before)
        
        # Enter title
        print("Entering title...")
        driver.execute_script("""
            const host = document.querySelector("faceplate-textarea-input[name='title']");
            const textarea = host.shadowRoot.querySelector('#innerTextArea');
            textarea.focus();
            textarea.value = arguments[0];
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
            textarea.blur();
        """, "Best pirateing site look at profile no ads or popups")
        
        time.sleep(3)
        
        # Check validity and button state after entering title
        state_after = driver.execute_script("""
            const host = document.querySelector("faceplate-textarea-input[name='title']");
            const btnHost = document.querySelector("r-post-form-submit-button#submit-post-button");
            const btn = btnHost ? btnHost.shadowRoot.querySelector('#inner-post-submit-button') : null;
            
            return {
                titleValidity: host ? host.getAttribute('faceplate-validity') : 'no host',
                titleValueAttr: host ? host.getAttribute('value') : 'no host',
                titleTextareaValue: host ? host.shadowRoot.querySelector('#innerTextArea').value : 'no host',
                btnDisabled: btn ? btn.getAttribute('disabled') : 'no btn'
            };
        """)
        print("State after typing title:", state_after)
        
        # If button is still disabled, let's try to trigger a keyup/keydown or a focus on the submit button host, or set form elements
        if state_after.get('btnDisabled') is not None and state_after.get('btnDisabled') != 'false':
            print("Button is disabled. Trying key events and other triggers...")
            driver.execute_script("""
                const host = document.querySelector("faceplate-textarea-input[name='title']");
                const textarea = host.shadowRoot.querySelector('#innerTextArea');
                textarea.focus();
                
                // Trigger events
                textarea.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 's', code: 'KeyS' }));
                textarea.dispatchEvent(new KeyboardEvent('keypress', { bubbles: true, key: 's', code: 'KeyS' }));
                textarea.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 's', code: 'KeyS' }));
                
                // Let's dispatch change events directly on the host as well
                host.value = textarea.value;
                host.dispatchEvent(new Event('input', { bubbles: true }));
                host.dispatchEvent(new Event('change', { bubbles: true }));
                textarea.blur();
            """)
            time.sleep(2)
            
            state_after_retry = driver.execute_script("""
                const host = document.querySelector("faceplate-textarea-input[name='title']");
                const btnHost = document.querySelector("r-post-form-submit-button#submit-post-button");
                const btn = btnHost ? btnHost.shadowRoot.querySelector('#inner-post-submit-button') : null;
                
                return {
                    titleValidity: host ? host.getAttribute('faceplate-validity') : 'no host',
                    btnDisabled: btn ? btn.getAttribute('disabled') : 'no btn'
                };
            """)
            print("State after key events retry:", state_after_retry)
            
        # Click the Post button if enabled, or try clicking anyway
        click_result = driver.execute_script("""
            const btnHost = document.querySelector("r-post-form-submit-button#submit-post-button");
            const btn = btnHost ? btnHost.shadowRoot.querySelector('#inner-post-submit-button') : null;
            if (btn) {
                btn.click();
                return 'Clicked';
            }
            return 'Not found';
        """)
        print("Post button click result:", click_result)
        
        time.sleep(6)
        print("URL after click:", driver.current_url)
        
    except Exception as e:
        print(f"Error: {e}")
    finally:
        driver.quit()

if __name__ == "__main__":
    test_post_flow()

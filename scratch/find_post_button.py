import os
import time
import json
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

def main():
    options = Options()
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    
    try:
        print("Navigating to login page...")
        driver.get("https://www.reddit.com/login/")
        time.sleep(5)
        
        # Enter credentials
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
        
        print(f"Current URL: {driver.current_url}")
        
        # Traverse DOM recursively to find the Post button
        traverse_script = """
        const results = [];
        
        function traverse(element, path = []) {
            if (!element) return;
            
            let classNameStr = "";
            if (element.className) {
                if (typeof element.className === 'string') {
                    classNameStr = element.className;
                } else if (element.className.baseVal) {
                    classNameStr = element.className.baseVal;
                }
            }
            
            const elementSelector = element.tagName.toLowerCase() + 
                                    (element.id ? '#' + element.id : '') + 
                                    (classNameStr ? '.' + classNameStr.split(' ').filter(Boolean).join('.') : '');
            
            const currentPath = [...path, elementSelector];
            
            let isPostButton = false;
            let attrs = {};
            if (element.attributes) {
                for (let i = 0; i < element.attributes.length; i++) {
                    const attr = element.attributes[i];
                    attrs[attr.name] = attr.value;
                }
            }
            
            const textContent = (element.innerText || element.textContent || "").trim();
            
            if (element.tagName === 'BUTTON' || element.getAttribute('role') === 'button' || element.getAttribute('type') === 'submit') {
                if (textContent.toLowerCase() === 'post' || textContent.toLowerCase() === 'submit' || (attrs.class && attrs.class.includes('post'))) {
                    isPostButton = true;
                }
            }
            
            if (isPostButton) {
                results.push({
                    tagName: element.tagName,
                    id: element.id,
                    className: classNameStr,
                    attributes: attrs,
                    text: textContent,
                    path: currentPath.join(' -> ')
                });
            }
            
            // Traverse shadow root if exists
            if (element.shadowRoot) {
                const shadowChildren = element.shadowRoot.querySelectorAll('*');
                shadowChildren.forEach(child => {
                    traverse(child, [...currentPath, '#shadow-root']);
                });
            }
            
            // Traverse light children
            for (let i = 0; i < element.children.length; i++) {
                traverse(element.children[i], path);
            }
        }
        
        traverse(document.body);
        return results;
        """
        
        found_buttons = driver.execute_script(traverse_script)
        print(f"Found {len(found_buttons)} matching buttons:")
        for idx, btn in enumerate(found_buttons):
            print("-" * 60)
            print(f"Button {idx}:")
            print(f"  Tag: {btn['tagName']}")
            print(f"  Path: {btn['path']}")
            print(f"  Attrs: {json.dumps(btn['attributes'], indent=2)}")
            print(f"  Text: '{btn['text']}'")
            
    except Exception as e:
        print(f"Error: {e}")
    finally:
        driver.quit()

if __name__ == "__main__":
    main()

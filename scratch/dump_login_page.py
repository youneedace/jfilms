import os
import time
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager

def main():
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("window-size=1280,1000")
    options.add_argument("user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    
    # Use persistent profile if needed, or just standard session
    profile_path = os.path.abspath("chrome_profile")
    options.add_argument(f"--user-data-dir={profile_path}")
    
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    
    try:
        print("Navigating to https://www.reddit.com/login/ ...")
        driver.get("https://www.reddit.com/login/")
        time.sleep(8)
        
        print("Saving screenshot to scratch/login_debug_dump.png ...")
        driver.save_screenshot("scratch/login_debug_dump.png")
        
        print("Saving page source to scratch/login_debug_dump.html ...")
        with open("scratch/login_debug_dump.html", "w", encoding="utf-8") as f:
            f.write(driver.page_source)
            
        print("Current URL:", driver.current_url)
    finally:
        driver.quit()

if __name__ == "__main__":
    main()

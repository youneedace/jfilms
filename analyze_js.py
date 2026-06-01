import os
import urllib.request
import re

base_url = 'https://photoeditorai.io'
files = [
    '/_nuxt/84552a3.js',
    '/_nuxt/8cf9a67.js',
    '/_nuxt/0d42985.js',
    '/_nuxt/720f8b6.js',
    '/_nuxt/154ffb9.js',
    '/_nuxt/700c889.js',
    '/_nuxt/b1071f2.js',
    '/_nuxt/3d6c1ba.js',
    '/_nuxt/73e8ccf.js'
]

keywords = ['api', 'url', 'key', 'replicate', 'token', 'model', 'inpaint', 'sdxl', 'bearer', 'headers']

print("Starting JS analysis...")
for f in files:
    url = base_url + f
    print(f"Downloading {url}...")
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            content = response.read().decode('utf-8', errors='ignore')
            print(f"Downloaded {len(content)} characters. Searching...")
            
            # Find matching snippets
            for match in re.finditer(r'(.{0,100})(replicate|bearer|api/|/api|inpaint|sdxl|baseUrl|BASE_URL|baseURL)(.{0,100})', content, re.IGNORECASE):
                snippet = match.group(0).strip().replace('\n', ' ')
                print(f"   -> Found snippet in {f}: {snippet}")
    except Exception as e:
        print(f"Error reading {f}: {e}")

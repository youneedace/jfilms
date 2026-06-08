import os
import re
import subprocess

diff_dir = "/Users/nic/Desktop/jfilms/scratch/extracted_diffs"
cwd = "/Users/nic/Desktop/jfilms"

file_map = {
    "TopBar.jsx": "src/components/TopBar.jsx",
    "Navbar.jsx": "src/components/Navbar.jsx",
    "MovieModal.jsx": "src/components/MovieModal.jsx",
    "SearchOverlay.jsx": "src/components/SearchOverlay.jsx",
    "MovieCard.jsx": "src/components/MovieCard.jsx",
    "Home.jsx": "src/pages/Home.jsx",
    "Movies.jsx": "src/pages/Movies.jsx",
    "TVShows.jsx": "src/pages/TVShows.jsx",
    "ComingSoon.jsx": "src/pages/ComingSoon.jsx",
    "AnimeContent.jsx": "src/pages/AnimeContent.jsx",
    "KDramaContent.jsx": "src/pages/KDramaContent.jsx",
    "ComicsContent.jsx": "src/pages/ComicsContent.jsx",
    "ComicsReader.jsx": "src/pages/ComicsReader.jsx",
    "SupportPage.jsx": "src/pages/SupportPage.jsx",
    "VIPPage.jsx": "src/pages/VIPPage.jsx",
    "LoginPage.jsx": "src/pages/LoginPage.jsx",
    "ResetPassword.jsx": "src/pages/ResetPassword.jsx",
    "DMCAPage.jsx": "src/pages/DMCAPage.jsx",
    "AccountPage.jsx": "src/pages/AccountPage.jsx",
    "App.jsx": "src/App.jsx",
    "index.css": "src/index.css"
}

# Find all diff files
diff_files = [f for f in os.listdir(diff_dir) if f.endswith(".diff")]

# Parse step numbers to sort them chronologically
def get_step_and_sub(filename):
    match = re.match(r"step_(\d+)_(\d+)_(.*)\.diff", filename)
    if match:
        return int(match.group(1)), int(match.group(2)), match.group(3)
    return 999999, 0, filename

diff_files.sort(key=get_step_and_sub)

applied_count = 0
failed_files = []

for filename in diff_files:
    step, sub, base = get_step_and_sub(filename)
    if step > 2050: # Only apply up to the system updates log phase approved by the user
        continue
        
    # Exclude files like walkthrough.md, task.md, server.js (we don't want server changes or doc changes)
    if "walkthrough" in base or "task" in base or "server" in base:
        continue
        
    # Find mapped path
    mapped_path = None
    for k, v in file_map.items():
        if k in base:
            mapped_path = v
            break
            
    if not mapped_path:
        print(f"Skipping step {step} ({filename}) - no file mapping found")
        continue
        
    diff_path = os.path.join(diff_dir, filename)
    with open(diff_path, 'r', encoding='utf-8') as df:
        diff_content = df.read()
        
    # Construct git diff patch content
    patch_content = f"--- a/{mapped_path}\n+++ b/{mapped_path}\n" + diff_content + "\n"
    
    # Write to a temporary patch file
    temp_patch = os.path.join(cwd, "scratch", "temp_patch.patch")
    with open(temp_patch, 'w', encoding='utf-8') as pf:
        pf.write(patch_content)
        
    # Check if patch applies
    check_cmd = ["git", "apply", "--check", "scratch/temp_patch.patch"]
    res = subprocess.run(check_cmd, cwd=cwd, capture_output=True, text=True)
    if res.returncode == 0:
        # Apply the patch
        apply_cmd = ["git", "apply", "--whitespace=nowarn", "scratch/temp_patch.patch"]
        res_apply = subprocess.run(apply_cmd, cwd=cwd, capture_output=True, text=True)
        if res_apply.returncode == 0:
            print(f"Successfully applied step {step} to {mapped_path}")
            applied_count += 1
        else:
            print(f"Failed to apply step {step} to {mapped_path}: {res_apply.stderr}")
            failed_files.append((filename, res_apply.stderr))
    else:
        # Try with --3way or fuzzy mapping if possible, or report
        # Let's try 3way merge
        apply_3way = ["git", "apply", "--3way", "--whitespace=nowarn", "scratch/temp_patch.patch"]
        res_3way = subprocess.run(apply_3way, cwd=cwd, capture_output=True, text=True)
        if res_3way.returncode == 0:
            print(f"Successfully applied step {step} to {mapped_path} (using 3way merge)")
            applied_count += 1
        else:
            print(f"Patch check failed for step {step} ({filename}) on {mapped_path}: {res.stderr or res_3way.stderr}")
            failed_files.append((filename, res.stderr or res_3way.stderr))

print(f"\nApplied {applied_count} patches successfully. {len(failed_files)} failed.")

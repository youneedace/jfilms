import subprocess
import json
import os
import sys

def run_command(cmd):
    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
        return result.stdout
    except subprocess.CalledProcessError as e:
        print(f"Error executing command: {' '.join(cmd)}")
        print(e.stderr)
        return None

def check_dependencies():
    # Verify ffmpeg and ffprobe are installed
    if not run_command(["ffmpeg", "-version"]):
        print("Error: 'ffmpeg' is not installed or not in PATH. Please install FFmpeg.")
        sys.exit(1)
    if not run_command(["ffprobe", "-version"]):
        print("Error: 'ffprobe' is not installed or not in PATH. Please install FFmpeg.")
        sys.exit(1)

def get_stream_info(file_path):
    # Retrieve technical specifications of the video file using ffprobe
    cmd = [
        "ffprobe", 
        "-v", "error", 
        "-select_streams", "v:0", 
        "-show_entries", "stream=width,height,r_frame_rate,codec_name", 
        "-of", "json", 
        file_path
    ]
    video_data = json.loads(run_command(cmd))
    
    cmd = [
        "ffprobe", 
        "-v", "error", 
        "-select_streams", "a:0", 
        "-show_entries", "stream=codec_name,sample_rate,channels", 
        "-of", "json", 
        file_path
    ]
    audio_data = json.loads(run_command(cmd))

    video_stream = video_data.get('streams', [{}])[0]
    audio_stream = audio_data.get('streams', [{}])[0]

    # Parse frame rate (can be "24/1" or "23976/1000")
    fps_raw = video_stream.get('r_frame_rate', '24/1')
    if '/' in fps_raw:
        num, den = map(int, fps_raw.split('/'))
        fps = num / den if den != 0 else 24
    else:
        fps = float(fps_raw)

    return {
        "width": video_stream.get("width"),
        "height": video_stream.get("height"),
        "fps": fps,
        "v_codec": video_stream.get("codec_name"),
        "a_codec": audio_stream.get("codec_name", "aac"),
        "sample_rate": audio_stream.get("sample_rate", "48000"),
        "channels": audio_stream.get("channels", 2)
    }

def process_concatenation(bumper_path, movie_path, output_path):
    check_dependencies()

    if not os.path.exists(bumper_path) or not os.path.exists(movie_path):
        print("Error: Input files do not exist.")
        return

    print("[1/3] Reading movie metadata...")
    movie_info = get_stream_info(movie_path)
    print(f"      Resolution: {movie_info['width']}x{movie_info['height']}")
    print(f"      Frame Rate: {movie_info['fps']:.2f} fps")
    print(f"      Video Codec: {movie_info['v_codec']}")
    print(f"      Audio Codec: {movie_info['a_codec']}")

    temp_bumper = "temp_matched_bumper.mp4"
    list_file = "temp_concat_list.txt"

    print("[2/3] Re-encoding bumper to match movie specifications...")
    # Matches resolution, aspect ratio, audio frequency, channels, frame rate, and codecs
    # without modifying the original movie (saves time and quality)
    reencode_cmd = [
        "ffmpeg", "-y",
        "-i", bumper_path,
        "-vf", f"scale={movie_info['width']}:{movie_info['height']}:force_original_aspect_ratio=decrease,pad={movie_info['width']}:{movie_info['height']}:(ow-iw)/2:(oh-ih)/2,fps={movie_info['fps']}",
        "-c:v", "libx264",
        "-c:a", "aac",
        "-ar", str(movie_info['sample_rate']),
        "-ac", str(movie_info['channels']),
        temp_bumper
    ]
    
    if run_command(reencode_cmd) is None:
        print("Failed to re-encode the bumper.")
        return

    print("[3/3] Concatenating bumper and movie streams...")
    # Write files list for the demuxer
    # Use absolute paths or clean relative paths for safety
    abs_bumper = os.path.abspath(temp_bumper)
    abs_movie = os.path.abspath(movie_path)
    
    with open(list_file, "w") as f:
        f.write(f"file '{abs_bumper}'\n")
        f.write(f"file '{abs_movie}'\n")

    # Stitch the files using the concat demuxer (takes seconds since no movie encoding occurs)
    concat_cmd = [
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", list_file,
        "-c", "copy",
        output_path
    ]

    if run_command(concat_cmd) is not None:
        print(f"\n[SUCCESS] Movie with intro bumper saved to: {output_path}")
    else:
        print("Failed to concatenate files.")

    # Cleanup temp files
    if os.path.exists(temp_bumper):
        os.remove(temp_bumper)
    if os.path.exists(list_file):
        os.remove(list_file)

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: python add_bumper.py <bumper_video> <movie_video> <output_video>")
    else:
        process_concatenation(sys.argv[1], sys.argv[2], sys.argv[3])

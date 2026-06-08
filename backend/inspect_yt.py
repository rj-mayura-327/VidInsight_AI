import sys

with open("inspect_result.txt", "w") as f:
    f.write("Python Version: " + sys.version + "\n\n")
    
    try:
        import youtube_transcript_api
        f.write("Package location: " + str(youtube_transcript_api.__file__) + "\n")
        f.write("Package attributes: " + str(dir(youtube_transcript_api)) + "\n\n")
        
        from youtube_transcript_api import YouTubeTranscriptApi
        f.write("YouTubeTranscriptApi type: " + str(type(YouTubeTranscriptApi)) + "\n")
        f.write("YouTubeTranscriptApi attributes: " + str(dir(YouTubeTranscriptApi)) + "\n")
    except Exception as e:
        f.write("Error during inspection: " + str(e) + "\n")

print("Diagnostics written to inspect_result.txt successfully!")

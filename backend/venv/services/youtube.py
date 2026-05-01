import requests

API_KEY = "YOUR_YOUTUBE_API_KEY"

def get_comments(video_id, max_results=100):
    url = f"https://www.googleapis.com/youtube/v3/commentThreads"
    
    params = {
        "part": "snippet",
        "videoId": video_id,
        "maxResults": max_results,
        "key": API_KEY
    }

    response = requests.get(url, params=params).json()

    comments = []
    for item in response.get("items", []):
        text = item["snippet"]["topLevelComment"]["snippet"]["textDisplay"]
        comments.append(text)

    return comments
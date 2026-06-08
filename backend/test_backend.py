import unittest
from fastapi.testclient import TestClient
from main import app
from utils import extract_video_id, fetch_video_metadata, format_time

class TestVidInsightBackend(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_url_extraction(self):
        """Tests extracting the 11-char video ID from various YouTube URL formats."""
        urls = [
            "https://www.youtube.com/watch?v=Ke8m6rEoxL4",
            "http://youtube.com/watch?v=Ke8m6rEoxL4",
            "https://youtu.be/Ke8m6rEoxL4",
            "https://www.youtube.com/embed/Ke8m6rEoxL4",
            "https://youtube.com/shorts/Ke8m6rEoxL4",
            "Ke8m6rEoxL4"
        ]
        for url in urls:
            vid = extract_video_id(url)
            self.assertEqual(vid, "Ke8m6rEoxL4", f"Failed to extract for URL: {url}")

    def test_invalid_url_extraction(self):
        """Tests that invalid links return None."""
        urls = [
            "https://google.com",
            "https://youtube.com",
            "not-a-youtube-video"
        ]
        for url in urls:
            self.assertIsNone(extract_video_id(url))

    def test_time_formatting(self):
        """Tests formatting seconds into time strings."""
        self.assertEqual(format_time(0), "00:00")
        self.assertEqual(format_time(75), "01:15")
        self.assertEqual(format_time(3665), "01:01:05")

    def test_fetch_metadata_fallback(self):
        """Tests fetch_video_metadata fallback with custom ID."""
        meta = fetch_video_metadata("Ke8m6rEoxL4")
        self.assertEqual(meta["video_id"], "Ke8m6rEoxL4")
        self.assertIn("Ke8m6rEoxL4", meta["video_url"])

    def test_health_endpoint(self):
        """Tests GET /api/health endpoint."""
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")

    def test_export_invalid_format(self):
        """Tests POST /api/export with invalid format."""
        payload = {
            "format": "docx",
            "metadata": {"title": "Test"},
            "summary": {"quick_summary": "Test"}
        }
        response = self.client.post("/api/export", json=payload)
        self.assertEqual(response.status_code, 400)
        self.assertIn("Unsupported export format", response.json()["detail"])

if __name__ == "__main__":
    unittest.main()

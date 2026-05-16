#!/usr/bin/env python3
import json
import os
import urllib.parse
from http.server import HTTPServer, BaseHTTPRequestHandler
from datetime import datetime, date

DATA_FILE = 'data.json'
STATIC_FILES = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/style.css': 'style.css',
    '/app.js': 'app.js'
}
CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
}


def load_data():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return get_initial_data()


def save_data(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def get_initial_data():
    return {
        "courses": {
            "english": {
                "name": "英语",
                "units": [
                    {
                        "id": "unit1",
                        "name": "基础词汇",
                        "words": [
                            {"id": "w1", "word": "apple", "phonetic": "/ˈæpl/", "meaning": "苹果", "example": "I eat an apple every day."},
                            {"id": "w2", "word": "banana", "phonetic": "/bəˈnɑːnə/", "meaning": "香蕉", "example": "Bananas are yellow."},
                            {"id": "w3", "word": "cat", "phonetic": "/kæt/", "meaning": "猫", "example": "The cat is sleeping."},
                            {"id": "w4", "word": "dog", "phonetic": "/dɔːɡ/", "meaning": "狗", "example": "I have a dog."},
                            {"id": "w5", "word": "elephant", "phonetic": "/ˈelɪfənt/", "meaning": "大象", "example": "Elephants are big."},
                            {"id": "w6", "word": "flower", "phonetic": "/ˈflaʊər/", "meaning": "花", "example": "The flower is beautiful."},
                            {"id": "w7", "word": "garden", "phonetic": "/ˈɡɑːrdn/", "meaning": "花园", "example": "We have a big garden."},
                            {"id": "w8", "word": "house", "phonetic": "/haʊs/", "meaning": "房子", "example": "This is my house."},
                            {"id": "w9", "word": "ice", "phonetic": "/aɪs/", "meaning": "冰", "example": "Ice is cold."},
                            {"id": "w10", "word": "juice", "phonetic": "/dʒuːs/", "meaning": "果汁", "example": "I like orange juice."}
                        ]
                    },
                    {
                        "id": "unit2",
                        "name": "日常用语",
                        "words": [
                            {"id": "w11", "word": "hello", "phonetic": "/həˈloʊ/", "meaning": "你好", "example": "Hello, how are you?"},
                            {"id": "w12", "word": "goodbye", "phonetic": "/ˌɡʊdˈbaɪ/", "meaning": "再见", "example": "Goodbye, see you tomorrow."},
                            {"id": "w13", "word": "please", "phonetic": "/pliːz/", "meaning": "请", "example": "Please help me."},
                            {"id": "w14", "word": "thank", "phonetic": "/θæŋk/", "meaning": "感谢", "example": "Thank you very much."},
                            {"id": "w15", "word": "sorry", "phonetic": "/ˈsɑːri/", "meaning": "对不起", "example": "I'm sorry for that."}
                        ]
                    }
                ]
            },
            "japanese": {
                "name": "日语",
                "units": [
                    {
                        "id": "unit1",
                        "name": "基础词汇",
                        "words": [
                            {"id": "j1", "word": "こんにちは", "phonetic": "konnichiwa", "meaning": "你好", "example": "こんにちは、元気ですか？"},
                            {"id": "j2", "word": "ありがとう", "phonetic": "arigatou", "meaning": "谢谢", "example": "ありがとうございます。"},
                            {"id": "j3", "word": "さようなら", "phonetic": "sayounara", "meaning": "再见", "example": "さようなら、また明日。"},
                            {"id": "j4", "word": "すみません", "phonetic": "sumimasen", "meaning": "对不起/不好意思", "example": "すみません、道を教えてください。"},
                            {"id": "j5", "word": "はい", "phonetic": "hai", "meaning": "是", "example": "はい、わかりました。"}
                        ]
                    }
                ]
            },
            "spanish": {
                "name": "西班牙语",
                "units": [
                    {
                        "id": "unit1",
                        "name": "基础词汇",
                        "words": [
                            {"id": "s1", "word": "hola", "phonetic": "/ˈola/", "meaning": "你好", "example": "¡Hola! ¿Cómo estás?"},
                            {"id": "s2", "word": "adiós", "phonetic": "/aˈðjos/", "meaning": "再见", "example": "¡Adiós! ¡Hasta mañana!"},
                            {"id": "s3", "word": "gracias", "phonetic": "/ˈɡɾaθjas/", "meaning": "谢谢", "example": "Muchas gracias."},
                            {"id": "s4", "word": "por favor", "phonetic": "/poɾ faˈβoɾ/", "meaning": "请", "example": "Por favor, ayúdame."},
                            {"id": "s5", "word": "lo siento", "phonetic": "/lo ˈsjento/", "meaning": "对不起", "example": "Lo siento mucho."}
                        ]
                    }
                ]
            }
        },
        "userProgress": {},
        "learningStats": {
            "streak": 0,
            "lastStudyDate": None,
            "totalStudyTime": 0,
            "dailyReviews": {}
        },
        "wordProgress": {}
    }


class RequestHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path

        if path == '/api/data':
            self.send_json(load_data())
        elif path in STATIC_FILES:
            self.serve_static(STATIC_FILES[path])
        else:
            self.send_error(404)

    def do_POST(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path

        if path == '/api/save':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))
            save_data(data)
            self.send_json({"success": True})
        else:
            self.send_error(404)

    def serve_static(self, filename):
        if os.path.exists(filename):
            _, ext = os.path.splitext(filename)
            content_type = CONTENT_TYPES.get(ext, 'text/plain')
            with open(filename, 'r', encoding='utf-8') as f:
                content = f.read()
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', len(content.encode('utf-8')))
            self.end_headers()
            self.wfile.write(content.encode('utf-8'))
        else:
            self.send_error(404)

    def send_json(self, data):
        content = json.dumps(data, ensure_ascii=False)
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', len(content.encode('utf-8')))
        self.end_headers()
        self.wfile.write(content.encode('utf-8'))

    def log_message(self, format, *args):
        pass


def main():
    server = HTTPServer(('localhost', 8080), RequestHandler)
    print('Server running at http://localhost:8080')
    print('Press Ctrl+C to stop the server')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nServer stopped')
        server.server_close()


if __name__ == '__main__':
    main()

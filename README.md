# StaticTest Engine

A simple, browser-based practice test application. Load your own test questions in JSON format, set a timer, and take tests with instant scoring and detailed review.

**No server backend required.** All data is stored in your browser's local storage. Fully self-contained static files—perfect for personal use, classroom testing, or corporate training.

## Features

- ✅ **User-Provided Questions** — Upload or paste your own test questions in JSON format
- ⏱️ **Countdown Timer** — Set any duration; test auto-finishes when time expires
- 📊 **Instant Scoring** — See your score and correct/incorrect count immediately
- 🔍 **Review Answers** — View all missed questions with correct answers highlighted
- 💾 **Local Storage** — All answers saved to browser; no data sent to server
- 🔒 **Secure** — Content Security Policy headers, XSS protection, no external dependencies
- 📱 **Responsive** — Works on desktop, tablet, and mobile browsers
- 🎨 **Clean UI** — Built with Tailwind CSS; no JavaScript frameworks

## Getting Started

### Locally (Python Development Server)

Requires Python 3.x (no npm, no build step).

```bash
cd /path/to/test-engine
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

### Docker (Recommended for Deployment)

Requires Docker.

```bash
# Build the image
docker build -t statictest-engine .

# Run the container
docker run --rm -p 8003:8003 statictest-engine

# Open http://localhost:8003
```

The Dockerfile uses `nginx:alpine` and serves on port 8003.

### Nginx (Production)

Copy the app files to your web root:

```bash
cp -r . /var/www/statictest-engine/
```

Use the provided `nginx.conf` as a template:

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/statictest-engine;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Enable and reload nginx:

```bash
sudo ln -s /etc/nginx/sites-available/statictest-engine /etc/nginx/sites-enabled/
sudo systemctl reload nginx
```

## How to Use

### 1. Prepare Your Test Questions

Create a JSON file with this structure:

```json
[
  {
    "question": "What is 2+2?",
    "options": ["3", "4", "5", "6"],
    "answer_index": 1
  },
  {
    "question": "What is the capital of France?",
    "options": ["London", "Berlin", "Paris", "Madrid"],
    "answer_index": 2
  }
]
```

**Required fields:**
- `question` (string) — The question text
- `options` (array of strings) — Answer choices
- `answer_index` (number) — Zero-based index of the correct answer

### 2. Load Questions

On the app's setup page:
- **Upload File:** Click "Browse" and select your .json file
- **Paste JSON:** Copy and paste JSON directly into the textarea

### 3. Set a Timer

Enter the duration in minutes (e.g., `60` for 60 minutes).

### 4. Take the Test

Click "Start Test" to begin. The app shows:
- **Timer** — Countdown in real-time
- **Progress** — Current question number (e.g., "5 / 100")
- **Question** — The question text
- **Options** — Click anywhere on an option to select it
- **Navigation** — Use Previous/Next buttons to move between questions

Your answers are auto-saved as you navigate.

### 5. Review Results

After finishing:
- See your score (percentage and raw count)
- Click "Review Answers" to see missed questions with correct answers
- Click "Retake Test" to try the same questions again
- Click "Load New Set" to return to setup and load different questions

## Project Structure

```
.
├── README.md              # This file
├── .gitignore            # Git ignore rules
├── Dockerfile            # Docker image definition
├── nginx.conf            # Nginx server configuration
├── index.html            # Main app (HTML markup)
├── readme.html           # Help documentation
├── app.js                # Application logic (ES module)
└── style.css             # Styling (Tailwind + custom)
```

## Security

The app includes several security measures:

- **Content Security Policy (CSP)** — Restricts inline scripts and external resource loading
- **XSS Protection** — Question text and answers are HTML-escaped before display
- **No External Data** — All test data stays in the browser; nothing sent to servers
- **HTTPS Ready** — Secure headers configured for production deployments
- **Permissions Restricted** — Disabled camera, microphone, geolocation access

See `nginx.conf` for the full list of security headers.

## Local Storage

The app stores the following in browser local storage:

- `questionSet` — Your loaded test questions (JSON string)
- `timerSetting` — Your configured timer duration
- `userAnswers` — Your answers (array of indices)
- `currentQuestionIndex` — Current question number
- `testEndTime` — Timestamp when test expires

**Data is never sent to any server.** Clearing browser cache or local storage will delete this data.

## Browser Compatibility

- Chrome/Chromium (90+)
- Firefox (88+)
- Safari (14+)
- Edge (90+)

Requires ES2015+ (modern JavaScript features) and localStorage support.

## Development

### No Build Step Required

This is a vanilla JavaScript project—no npm, webpack, or build tools. Files are served as-is.

### File Organization

- **index.html** — DOM structure, metadata, Tailwind CDN link
- **app.js** — Application logic as an ES module
- **style.css** — Custom styling (Tailwind utilities + overrides)
- **readme.html** — Help documentation (same structure as index.html)

### Debugging

Browser console logs are available in DevTools. The app includes debug logging at key points:
- File upload
- JSON validation
- Test start
- Timer expiry

Open DevTools (F12) and watch the Console tab while using the app.

## Troubleshooting

**Q: I uploaded a JSON file but got an error.**
- Ensure your JSON is valid (use [jsonlint.com](https://jsonlint.com) to check).
- Verify all required fields are present: `question`, `options` (array), `answer_index` (number).

**Q: The test didn't start.**
- Check that you've loaded questions AND set a timer (both required).
- Ensure the timer is greater than 0.

**Q: My answers disappeared.**
- Clearing browser cache or local storage will delete test data.
- Test data is only saved while a test is in progress.

**Q: Can I edit questions after loading them?**
- No. Load new questions by clicking "Load New Set" on the results page.

**Q: Does this work offline?**
- Once loaded, the app works offline. However, you must be online to initially download index.html and app.js.

## Customization

### Styling

Edit `style.css` or add custom Tailwind classes directly to HTML. The app uses Tailwind CSS v4 from CDN.

### Timer Behavior

Modify the `startTimer()` function in `app.js` to adjust countdown display, warning notifications, etc.

### Question Validation

Customize JSON validation rules in the `validateAndSaveQuestions()` function in `app.js`.

## Contributing

This is a standalone project. Feel free to fork and customize for your needs.

## License

This project is provided as-is for educational and personal use. Modify and distribute as needed.

## Support

For help using the app, click the **Help ❓** link in the top-right corner to view the built-in documentation (`readme.html`).

---

**Built with:** Vanilla JavaScript, Tailwind CSS, nginx, Docker  
**Hosting:** Static files only—no backend required  
**Data:** 100% local storage—no external servers

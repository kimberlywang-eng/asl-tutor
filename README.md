ASL Fingerspelling Tutor

A browser app that watches your hand through the webcam and teaches you ASL.
Built with HTML, CSS, JavaScript and Google's MediaPipe Hand Landmarker. 

Try it:
Live at: https://kimberlywang-eng.github.io/asl-tutor/

Run it locally:
Open the folder in VS Code, right-click index.html, and choose "Open with Liver Server" on lower right corner of the VS Code software. 

How it works:
MediaPipe finds 21 points on your hand, signs.js checks which fingers are up and whether the thumb sticks out, then matches that to a recipe for each letter.
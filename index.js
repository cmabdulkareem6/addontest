import express from "express";
import mongoose from "mongoose";

const app = express();
app.use(express.json());
app.use(express.urlencoded());

// MongoDB Connection
mongoose.connect("mongodb://127.0.0.1:27017/courseenrollment")
    .then(() => console.log("MongoDB connected"))
    .catch((err) => console.error("MongoDB connection error:", err));

// Schema : Couse Schema - To store course details
const courseSchema = new mongoose.Schema({
    title: String,
    code: { type: String, unique: true },
    description: String,
});

// Schema : Student Schema - To store student details
const studentSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    enrolledCourses: [String],
});

const feedbackSchema = new mongoose.Schema({
    studentEmail: String,
    courseCode: String,
    feedback: String,
});

const Course = mongoose.model("Course", courseSchema);
const Student = mongoose.model("Student", studentSchema);
const Feedback = mongoose.model("Feedback", feedbackSchema);

// Route handler - to create a new course
app.post("/courses", (req, res) => {
    const { title, code, description } = req.body;
    Course.create({ title, code: code.toUpperCase(), description })
        .then((course) => {
            res.status(201).json(course)
        })
        .catch((err) => {
            res.status(400).json({ error: err.message });
        });
});

// Route handler - to get all courses
app.get("/courses", (req, res) => {
    Course.find({})
        .then((courses) => res.json(courses))
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Route handler - to get a specific course
app.get("/courses/:code", (req, res) => {
    Course.findOne({ code: req.params.code.toUpperCase() })
        .then((course) => {
            if (!course) return res.status(404).json({ error: "Course not found" });
            res.status(200).json(course);
        })
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Route handler - to update a specific course
app.put("/courses/:code", (req, res) => {
    Course.findOneAndUpdate({ code: req.params.code.toUpperCase() }, req.body, { new: true })
        .then((course) => {
            if (!course) return res.status(404).json({ error: "Course not found" });
            res.status(200).json(course);
        })
        .catch((err) => {
            res.status(400).json({ error: err.message })
        });
});

// Route handler - to delete a specific course
app.delete("/courses/:code", (req, res) => {
    const code = req.params.code.toUpperCase();
    Course.findOneAndDelete({ code })
        .then((course) => {
            if (!course) {
                return res.status(404).json({ error: "Course not found" });
            }
            res.json({ message: "Course deleted", course });
        })
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Route handler - to create a new student
app.post("/students", (req, res) => {
  const { name, email } = req.body;
  Student.create({ name, email: email.toLowerCase() })
    .then((student) => res.status(201).json(student))
    .catch((err) => {
      res.status(400).json({ error: err.message });
    });
});

app.get("/students", (req, res) => {
    Student.find({})
        .then((students) => res.json(students))
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Route handler - to enroll a student in a course
app.post("/students/:email/enroll", (req, res) => {
    const email = req.params.email.toLowerCase();
    const newCourse = req.body.courseCode.toUpperCase();

    Student.find({ email })
        .then(students => {
            if (!students || students.length === 0) return res.status(404).json({ error: "Student not found" });

            const student = students[0]; // get the first (and only) student
            const updatedCourses = [...student.enrolledCourses, newCourse];

            Student.findOneAndUpdate(
                { email },
                { enrolledCourses: updatedCourses },
                { new: true }
            )
                .then(updatedStudent => res.json({ message: "Course enrolled", student: updatedStudent }))
                .catch(err => res.status(400).json({ error: err.message }));
        })
        .catch(err => res.status(500).json({ error: err.message }));
});

// Route handler - to get enrolled courses of a student
app.get("/students/:email/courses", (req, res) => {
    Student.find({ email: req.params.email.toLowerCase() })
        .then((student) => {
            if(!student || student.length === 0) return res.status(404).json({ error: "Student not found" });
            student = student[0];
            res.status(200).json({student: student.name, enrolledCourses: student.enrolledCourses});
        })
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Route handler - to create a new feedback
app.post("/feedback", (req, res) => {
    const { studentEmail, courseCode, feedback } = req.body;
    const email = studentEmail.toLowerCase();
    const code = courseCode.toUpperCase();

    // Find student (returns an array)
    Student.find({ email })
        .then(students => {
            if (!students || students.length === 0) return res.status(404).json({ error: "Student not found" });

            const student = students[0]; // get the first student

            // Find course
            Course.find({ code })
                .then((courses) => {
                    if (!courses || courses.length === 0) return res.status(404).json({ error: "Course not found" });

                    // Create feedback (this doesn't check if student is enrolled in course)
                    Feedback.create({ studentEmail: email, courseCode: code, feedback })
                        .then((feedback) => { res.status(201).json(feedback) })
                        .catch(err => res.status(400).json({ error: err.message }));
                })
                .catch(err => res.status(500).json({ error: err.message }));
        })
        .catch(err => res.status(500).json({ error: err.message }));
});

// Route handler - to get feedback for a specific course
app.get("/feedback/:courseCode", (req, res) => {
    Feedback.find({ courseCode: req.params.courseCode.toUpperCase() })
        .then((feedbacks) => res.json(feedbacks))
        .catch((err) => res.status(500).json({ error: err.message }));
});

app.put("/feedback/:id", (req, res) => {
    Feedback.findByIdAndUpdate(req.params.id, { feedback: req.body.feedback }, { new: true })
        .then((f) => {
            if (!f) return res.status(404).json({ error: "Feedback not found" });
            res.json(f);
        })
        .catch((err) => res.status(400).json({ error: err.message }));
});

// Route handler - to delete a specific feedback
app.delete("/feedback/:id", (req, res) => {
    Feedback.findByIdAndDelete(req.params.id)
        .then((feedback) => {
            if (!feedback) return res.status(404).json({ error: "Feedback not found" });
            res.json({ message: "Feedback deleted" });
        })
        .catch((err) => res.status(500).json({ error: err.message }));
});

// Feedback Form (can also send html file instead)
app.get("/feedback/form", (req, res) => {
    res.send(`
    <form method="POST" action="/feedback">
      <label>Student Email: <input type="email" name="studentEmail" required></label><br>
      <label>Course Code: <input type="text" name="courseCode" required></label><br>
      <label>Feedback: <textarea name="feedback" required></textarea></label><br>
      <button type="submit">Submit</button>
    </form>
  `);
});

// Listening to server via port 3000
const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

import { useEffect, useMemo, useState } from "react";
import "./App.css";

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

const TOPIC_QUIZ_BANK = {
  javascript: [
    {
      question: "What is the result of `2 + '2'` in JavaScript?",
      choices: ["4", "22", "NaN", "Error"],
      answer: "22",
      explanation:
        "In JavaScript, adding a number and a string concatenates them.",
      difficulty: "easy",
    },
    {
      question:
        "Which method creates a shallow copy of an array in JavaScript?",
      choices: ["map()", "slice()", "forEach()", "filter()"],
      answer: "slice()",
      explanation:
        "slice() returns a shallow copy of a portion of an array, leaving the original array unchanged.",
      difficulty: "medium",
    },
    {
      question: "What does `===` compare in JavaScript?",
      choices: ["Value only", "Type only", "Value and type", "Neither"],
      answer: "Value and type",
      explanation: "Strict equality checks both value and type.",
      difficulty: "easy",
    },
    {
      question: "Which one is asynchronous by default in JavaScript?",
      choices: ["Promises", "for loops", "Array.map", "변수 할당"],
      answer: "Promises",
      explanation: "Promises represent asynchronous operations.",
      difficulty: "hard",
    },
  ],
  python: [
    {
      question: "How do you define a function in Python?",
      choices: ["def", "fun", "function", "define"],
      answer: "def",
      explanation: "Python uses `def` keyword to define functions.",
      difficulty: "easy",
    },
    {
      question: "What type does `range(5)` return in Python?",
      choices: ["list", "tuple", "range", "set"],
      answer: "range",
      explanation: "range() returns a range object.",
      difficulty: "medium",
    },
    {
      question: "Which of these is immutable in Python?",
      choices: ["list", "dict", "set", "tuple"],
      answer: "tuple",
      explanation:
        "Tuples are immutable (+ hashable if elements are hashable).",
      difficulty: "easy",
    },
    {
      question: "What does PEP stand for?",
      choices: [
        "Python Enhancement Proposal",
        "Programming Example Page",
        "Project Evaluation Plan",
        "Python Execution Protocol",
      ],
      answer: "Python Enhancement Proposal",
      explanation: "PEP stands for Python Enhancement Proposal.",
      difficulty: "hard",
    },
  ],
  java: [
    {
      question: "Which keyword is used to inherit a class in Java?",
      choices: ["implements", "extends", "inherits", "super"],
      answer: "extends",
      explanation: "Java uses `extends` for class inheritance.",
      difficulty: "easy",
    },
    {
      question: "In Java, what is the base class of all other classes?",
      choices: ["Object", "Class", "Base", "Root"],
      answer: "Object",
      explanation: "Object is the root of the class hierarchy in Java.",
      difficulty: "easy",
    },
    {
      question: "Which Java collection allows duplicate elements?",
      choices: ["Set", "Map", "List", "Tree"],
      answer: "List",
      explanation: "List allows duplicates; Set does not.",
      difficulty: "medium",
    },
    {
      question: "What does the `final` keyword prevent in Java?",
      choices: ["assembly", "inheritance", "reflection", "IO"],
      answer: "inheritance",
      explanation:
        "`final` on a class prevents inheritance; on method prevents overriding.",
      difficulty: "hard",
    },
  ],
};

const DEFAULT_TIMER = 15;

function App() {
  const [selectedTopic, setSelectedTopic] = useState("javascript");
  const [difficulty, setDifficulty] = useState("all");
  const [numQuestions, setNumQuestions] = useState(5);
  const [quiz, setQuiz] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_TIMER);
  const [scoreHistory, setScoreHistory] = useState(() => {
    const stored = localStorage.getItem("scores");
    return stored ? JSON.parse(stored) : [];
  });

  const topicList = useMemo(() => Object.keys(TOPIC_QUIZ_BANK), []);

  const filteredBank = useMemo(() => {
    const bank = TOPIC_QUIZ_BANK[selectedTopic] || [];
    if (difficulty === "all") return bank;
    return bank.filter((q) => q.difficulty === difficulty);
  }, [selectedTopic, difficulty]);

  const isFinished = submitted || currentQuestion >= quiz.length;

  const score = useMemo(() => {
    return answers.filter((a) => a.selected === a.correct).length;
  }, [answers]);

  const highestScore = useMemo(() => {
    if (!scoreHistory.length) return 0;
    return Math.max(...scoreHistory.map((item) => item.score));
  }, [scoreHistory]);

  const performanceText = useMemo(() => {
    if (!quiz.length) return "";
    if (score === quiz.length) return "Excellent! Perfect score!";
    if (score >= quiz.length / 2) return "Good job!";
    return "Needs improvement.";
  }, [score, quiz.length]);

  useEffect(() => {
    if (!quiz.length || isFinished) return;

    if (timeLeft <= 0) {
      chooseAnswer(null, true);
      return;
    }

    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, quiz.length, isFinished]);

  const startQuiz = () => {
    const requestedCount = Math.max(1, Math.min(10, Number(numQuestions) || 5));

    const bank = shuffle(
      filteredBank.length ? filteredBank : TOPIC_QUIZ_BANK[selectedTopic] || [],
    );
    let newQuiz = bank.slice(0, requestedCount);

    if (!newQuiz.length) {
      newQuiz = Array.from({ length: requestedCount }, (_, idx) => ({
        question: `Placeholder: ${selectedTopic} #${idx + 1}`,
        choices: shuffle(["Answer A", "Answer B", "Answer C", "Answer D"]),
        answer: "Answer A",
        explanation: "Auto-generated placeholder question.",
        difficulty: "easy",
      }));
    }

    newQuiz = newQuiz.map((q) => ({ ...q, choices: shuffle(q.choices) }));

    setQuiz(newQuiz);
    setCurrentQuestion(0);
    setAnswers([]);
    setSubmitted(false);
    setTimeLeft(DEFAULT_TIMER);
  };

  const finalizeScore = (finalScore) => {
    const summary = {
      id: Date.now(),
      topic: selectedTopic,
      difficulty,
      score: finalScore,
      total: quiz.length,
      timestamp: new Date().toISOString(),
    };
    const updated = [...scoreHistory, summary].slice(-5);
    setScoreHistory(updated);
    localStorage.setItem("scores", JSON.stringify(updated));
  };

  const chooseAnswer = (choice, skip = false) => {
    if (isFinished || !quiz.length) return;

    const current = quiz[currentQuestion];
    const selected = choice === null ? "No answer" : choice;

    setAnswers((prev) => [
      ...prev,
      {
        question: current.question,
        selected,
        correct: current.answer,
        explanation: current.explanation || "No explanation provided.",
        skipped: skip || choice === null,
      },
    ]);

    const nextIndex = currentQuestion + 1;
    if (nextIndex >= quiz.length) {
      setSubmitted(true);
      const finalScore = score + (selected === current.answer ? 1 : 0);
      finalizeScore(finalScore);
    } else {
      setCurrentQuestion(nextIndex);
      setTimeLeft(DEFAULT_TIMER);
    }
  };

  const skipQuestion = () => {
    chooseAnswer(null, true);
  };

  const restart = () => {
    setQuiz([]);
    setCurrentQuestion(0);
    setAnswers([]);
    setSubmitted(false);
    setTimeLeft(DEFAULT_TIMER);
  };

  return (
    <main className="quiz-app">
      <h1>Knowledge Quiz Generator</h1>
      <p>
        Topic buttons, difficulty, timer, progress bar, and local history
        included.
      </p>

      <section className="config-panel">
        <div className="topic-buttons">
          {topicList.map((t) => (
            <button
              key={t}
              type="button"
              className={selectedTopic === t ? "active" : ""}
              onClick={() => setSelectedTopic(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        <label>
          Difficulty
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="all">All</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>

        <label>
          Number of questions (1–10)
          <input
            type="number"
            min="1"
            max="10"
            value={numQuestions}
            onChange={(e) => setNumQuestions(e.target.value)}
          />
        </label>

        <button onClick={startQuiz}>Generate Quiz</button>
      </section>

      {quiz.length > 0 && !isFinished && (
        <section className="question-card">
          <div className="question-header">
            <h2>
              Question {currentQuestion + 1} / {quiz.length}
            </h2>
            <span className="timer">Time left: {timeLeft}s</span>
          </div>

          <p>{quiz[currentQuestion].question}</p>
          <div className="progress-bar">
            <div
              style={{
                width: `${((currentQuestion + 0) / quiz.length) * 100}%`,
              }}
            />
          </div>

          <div className="choices">
            {quiz[currentQuestion].choices.map((choice) => (
              <button key={choice} onClick={() => chooseAnswer(choice)}>
                {choice}
              </button>
            ))}
          </div>

          <div className="bottom-actions">
            <button className="skip-btn" onClick={skipQuestion}>
              Skip Question
            </button>
            <p>
              Progress: {currentQuestion}/{quiz.length}
            </p>
          </div>

          <div className="cat-explanation">
            <p>
              Explanation:{" "}
              {quiz[currentQuestion].explanation || "No explanation."}
            </p>
          </div>
        </section>
      )}

      {isFinished && quiz.length > 0 && (
        <section className="results">
          <h2>Results</h2>
          <p>
            Your score: {score} / {quiz.length}
          </p>
          <p className="performance">{performanceText}</p>

          <ul>
            {answers.map((answer, idx) => (
              <li
                key={`${idx}-${answer.question}`}
                className={
                  answer.selected === answer.correct ? "correct" : "incorrect"
                }
              >
                <strong>{idx + 1}.</strong> {answer.question}
                <div className="detail">Your answer: {answer.selected}</div>
                <div className="detail">Correct: {answer.correct}</div>
                <div className="explain">Explanation: {answer.explanation}</div>
              </li>
            ))}
          </ul>

          <div className="result-actions">
            <button onClick={restart}>Create New Quiz</button>
            <button onClick={startQuiz}>Try Same Topic Again</button>
          </div>

          <div className="history">
            <h3>Score history (last 5 attempts)</h3>
            <p>Best score: {highestScore}</p>
            <ol>
              {scoreHistory.map((item) => (
                <li key={item.id}>
                  {new Date(item.timestamp).toLocaleString()} - {item.topic} (
                  {item.difficulty}) - {item.score}/{item.total}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </main>
  );
}

export default App;

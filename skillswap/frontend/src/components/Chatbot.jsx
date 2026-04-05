import React, { useState, useEffect, useRef } from 'react';

var FAQS = [
  // Required 10 FAQs
  {
    keywords: ['register', 'sign up', 'create account', 'how do i register'],
    answer: 'Click on the Sign Up button, fill in your details, and verify your email to complete registration.'
  },
  {
    keywords: ['reset password', 'forgot password', 'forgot my password', 'change password'],
    answer: 'Go to the Login page, click on "Forgot Password," enter your registered email, and follow the instructions sent to your inbox.'
  },
  {
    keywords: ['course notes', 'ppt', 'notes', 'access notes', 'download notes', 'presentation'],
    answer: 'Only approved learners can access notes and PPTs uploaded by the mentor in their respective course sections.'
  },
  {
    keywords: ['upload notes', 'upload assignment', 'can i upload', 'upload my own'],
    answer: 'No, only mentors can upload notes, PPTs, and assignments. Learners can only submit their completed assignments.'
  },
  {
    keywords: ['submit assignment', 'how do i submit', 'assignment submission'],
    answer: 'Once the mentor has uploaded the assignment, approved learners can download it, complete it, and submit through the platform using the Submit button on the session page.'
  },
  {
    keywords: ['mentor approved', 'approved by mentor', 'know if approved', 'approval status'],
    answer: 'You will receive a notification in your dashboard bell icon when a mentor approves your access to their session.'
  },
  {
    keywords: ['who can create assignment', 'create assignments', 'who creates'],
    answer: 'Only mentors can create and assign assignments to their learners.'
  },
  {
    keywords: ['file type', 'what files', 'file format', 'upload format', 'allowed files'],
    answer: 'Mentors can upload files in PDF, PPT, or DOCX formats for notes and assignments. File size is limited to 20MB per upload.'
  },
  {
    keywords: ['cannot see', 'unable to see', 'course materials', 'why cant i see', 'access denied', 'not approved'],
    answer: 'Only learners approved by the mentor have access to course materials. If you are not approved, contact your mentor or request to join the session from the Sessions page.'
  },
  {
    keywords: ['get notifications', 'how notifications', 'bell icon', 'notification'],
    answer: 'Any updates, approvals, or announcements by your mentor will appear in the bell icon on your dashboard navbar. You\'ll be notified for approvals, new notes, PPTs, and assignment uploads.'
  },
  // Additional helpful FAQs
  {
    keywords: ['mentor', 'teach', 'host', 'create session'],
    answer: 'To become a mentor, click "Host Session" after logging in. Fill in the session details like title, description, category, date and max participants. Your session will be listed publicly.'
  },
  {
    keywords: ['learner', 'join', 'book', 'enroll', 'request to join'],
    answer: 'To join a session, go to Browse Sessions, find one you like, and click "Request to Join". The mentor will review your request and approve or reject it. You\'ll see the status in your Dashboard.'
  },
  {
    keywords: ['chat', 'message', 'communicate', 'talk'],
    answer: 'Live chat is available on the session page once your booking is approved. Both the mentor and approved learners can chat in real time during the session.'
  },
  {
    keywords: ['hello', 'hi', 'hey', 'help'],
    answer: 'Hi there! 👋 I\'m the SkillSwap assistant. Ask me anything about how the platform works!'
  }
];

function getBotReply(input) {
  var lower = input.toLowerCase();
  for (var i = 0; i < FAQS.length; i++) {
    var faq = FAQS[i];
    for (var j = 0; j < faq.keywords.length; j++) {
      if (lower.includes(faq.keywords[j])) {
        return faq.answer;
      }
    }
  }
  return "I'm not sure about that. Try asking about: how to join a session, how to host, live chat, reviews, notifications, or roles. You can also browse the Sessions page to explore!";
}

export default function Chatbot() {
  var [open, setOpen] = useState(false);
  var [messages, setMessages] = useState([
    { from: 'bot', text: 'Hi! 👋 I\'m your SkillSwap assistant. Ask me anything about the platform!' }
  ]);
  var [input, setInput] = useState('');
  var [hasOpened, setHasOpened] = useState(false);
  var bottomRef = useRef(null);

  // Auto-open for first-time visitors
  useEffect(function() {
    var seen = localStorage.getItem('chatbot_seen');
    if (!seen) {
      setTimeout(function() {
        setOpen(true);
        setHasOpened(true);
        localStorage.setItem('chatbot_seen', 'true');
      }, 2000);
    }
  }, []);

  useEffect(function() {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  function handleSend(e) {
    e.preventDefault();
    var text = input.trim();
    if (!text) return;

    var userMsg = { from: 'user', text: text };
    var botMsg = { from: 'bot', text: getBotReply(text) };

    setMessages(function(prev) { return prev.concat([userMsg, botMsg]); });
    setInput('');
  }

  function handleToggle() {
    setOpen(!open);
    setHasOpened(true);
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat window */}
      {open && (
        <div className="mb-3 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
          style={{ height: '420px' }}>
          {/* Header */}
          <div className="bg-indigo-600 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-indigo-600 font-bold text-sm">S</div>
              <div>
                <p className="text-white font-semibold text-sm">SkillSwap Assistant</p>
                <p className="text-indigo-200 text-xs">Always here to help</p>
              </div>
            </div>
            <button onClick={function() { setOpen(false); }} className="text-white hover:text-indigo-200 text-lg">✕</button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50">
            {messages.map(function(m, i) {
              return (
                <div key={i} className={m.from === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div className={m.from === 'user'
                    ? 'bg-indigo-600 text-white text-sm px-3 py-2 rounded-2xl rounded-tr-sm max-w-xs'
                    : 'bg-white text-gray-700 text-sm px-3 py-2 rounded-2xl rounded-tl-sm max-w-xs shadow-sm border border-gray-100'}>
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Quick questions */}
          <div className="px-3 py-2 bg-white border-t border-gray-100 flex gap-1 flex-wrap">
            {['How to register?', 'Reset password?', 'Access notes?', 'Submit assignment?'].map(function(q) {
              return (
                <button key={q} onClick={function() {
                  var botReply = getBotReply(q);
                  setMessages(function(prev) { return prev.concat([{ from: 'user', text: q }, { from: 'bot', text: botReply }]); });
                }}
                  className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded-full hover:bg-indigo-100 transition">
                  {q}
                </button>
              );
            })}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="flex gap-2 px-3 py-3 bg-white border-t border-gray-100">
            <input
              value={input}
              onChange={function(e) { setInput(e.target.value); }}
              placeholder="Ask something..."
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button type="submit" className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-indigo-700 transition">
              ➤
            </button>
          </form>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={handleToggle}
        className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg flex items-center justify-center text-2xl transition relative"
      >
        {open ? '✕' : '💬'}
        {!hasOpened && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-pulse" />
        )}
      </button>
    </div>
  );
}

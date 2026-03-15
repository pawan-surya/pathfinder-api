// routes/hub.routes.js
const express = require('express');
const router  = express.Router();
const { optionalAuth } = require('../middleware/auth');

const RESOURCES = [
  { id:1, category:'Local Services', icon:'🏘️', items:['Career Counselors','Business Mentors','Financial Advisors','Legal Aid'] },
  { id:2, category:'Online Platforms', icon:'🌐', items:['Coursera','LinkedIn Learning','Upwork','AngelList'] },
  { id:3, category:'Government Schemes', icon:'🏛️', items:['Startup India','MUDRA Loans','Skill India','National Apprenticeship'] },
  { id:4, category:'Global Networks', icon:'🌍', items:['YCombinator','Techstars','GAN Network','Founder Institute'] },
];

const ARTICLES = [
  { id:1, category:'Career', title:'How to negotiate your first salary', excerpt:'A step-by-step script that works across industries.', readTime:'5 min', views:1240 },
  { id:2, category:'Business', title:'Validating your idea in 7 days', excerpt:'The leanest possible validation framework for Indian entrepreneurs.', readTime:'8 min', views:3400 },
  { id:3, category:'Finance', title:'The 50/30/20 rule — adapted for India', excerpt:'How to budget when ₹ stretches differently in Mumbai vs Mysore.', readTime:'6 min', views:2100 },
  { id:4, category:'Travel', title:'Moving to Singapore on an EP visa', excerpt:'Everything an Indian professional needs to know in 2025.', readTime:'10 min', views:890 },
  { id:5, category:'School', title:'Cracking competitive exams while working', excerpt:'Time-blocking strategies from toppers who did it.', readTime:'7 min', views:1670 },
  { id:6, category:'Business', title:'Low-cost marketing for Indian SMEs', excerpt:'Zero-budget tactics that actually generate leads.', readTime:'9 min', views:2800 },
];

router.get('/resources', optionalAuth, (req, res) => res.json({ success:true, data:RESOURCES }));
router.get('/articles',  optionalAuth, (req, res) => {
  const { category, search } = req.query;
  let articles = [...ARTICLES];
  if (category) articles = articles.filter(a => a.category.toLowerCase() === category.toLowerCase());
  if (search)   articles = articles.filter(a => a.title.toLowerCase().includes(search.toLowerCase()));
  res.json({ success:true, data:articles });
});

module.exports = router;

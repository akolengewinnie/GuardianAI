// src/lib/api.js (modified)
import { supabase } from './supabase'

async function callDeepSeek(system, user, maxTokens = 1200) {
  const { data, error } = await supabase.functions.invoke('deepseek-proxy', {
    body: { system, user, max_tokens: maxTokens },
  })

  if (error) throw new Error(error.message)
  const content = data?.choices?.[0]?.message?.content
  if (!content) throw new Error('Empty AI response')

  return JSON.parse(content)
}

export async function generateChecklists(age) {
  const system = `You are a developmental screening assistant.
Generate 5 parent-report questions for a ${age}-month-old.
Distribute them across these domains: Sensory, Speech, Feeding, Social.
Return a JSON object with a "questions" array. Each item must have: id, domain, text, options (e.g., ['Never', 'Sometimes', 'Often', 'Always']).`

  return await callDeepSeek(system, `Age: ${age} months. Return only valid JSON.`, 900)
}

export async function generatePlan(payload) {
  const { learner, battery, time, focus } = payload
  const system = `You are an intervention planner for autism caregivers.
Create a practical home activity plan based on the learner's profile and current battery level.
Return JSON with: title, summary, steps (array of strings), materials (array of strings), supports (array of objects with category and label).`

  const user = `Learner: ${learner.preferredName || 'the learner'}, age ${learner.age}.
Battery: ${battery}. Available time: ${time} minutes. Focus area: ${focus}.
Interests: ${(learner.interests || []).join(', ') || 'none listed'}.
Checked skills: ${JSON.stringify(learner.checklists || [])}.
Return only valid JSON.`

  return await callDeepSeek(system, user, 2000)
}
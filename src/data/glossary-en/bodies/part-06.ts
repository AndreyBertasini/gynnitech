import type { TermBody } from '../../../lib/glossary';

/** English glossary, batch 6: experimentation and product analytics. Hand-written translation of the Italian bodies. */
export const bodiesEn06: Record<string, TermBody> = {
  'a-b-testing': {
    why: `Comparing the month after a change with the month before mixes the effect of the change with seasonality, running campaigns and shifts in the traffic mix. Random assignment breaks this tangle: if the two variants receive statistically identical users, the residual difference in the metric can be attributed to the change. That is why the A/B test is the tool that tells a correlation from a cause, and why it is worth running before investing weeks of development in a feature.`,
    how: `You start from a hypothesis written in one sentence, a primary metric and two or three guardrail metrics (for example revenue per visitor and load time). You fix the minimum effect you care about detecting and, from that, the number of users per variant, computed before starting. You assign each user to a variant in a stable way, for example with a hash of the user identifier, let it run for a whole number of weeks and look at the result only once, at the end. If the test is stopped early, the false positive rate grows.`,
    example: `A sign-up page converts at 4.0%. You want to detect a relative increase of 10% (from 4.0% to 4.4%) with 80% power and a 5% significance threshold: you need about 39,000 users per variant. With 6,000 visitors a day, split in half, it takes two weeks. In the end variant B converts at 4.5% against A's 4.0%, with a 95% confidence interval of the increase between about +0.2 and +0.8 percentage points: the effect is positive, but the uncertainty is wide and it is worth telling the decision-maker.`,
    sql: `SELECT
    variant,
    count() AS users,
    sum(converted) AS conversions,
    round(sum(converted) / count() * 100, 2) AS cr_pct
FROM ab_assignments
WHERE experiment_id = 'signup_form_v2'
GROUP BY variant
ORDER BY variant;`,
    pitfalls: `The costliest mistake is to look at the results every day and stop as soon as a p-value below 0.05 appears: that way false positives can exceed 20%. Other frequent mistakes are contamination between variants (the same user seeing both), an assignment ratio different from the one designed (sample ratio mismatch, which signals a tracking bug) and judging dozens of segments after the test, which always finds some random winner.`,
    related: ['conversion-rate', 'hadi-cycles', 'segmentation', 'product-analytics'],
  },

  'activation-rate': {
    why: `Getting a user to sign up costs money; if they then never experience the product's value, the cost is lost. The activation rate measures the step between "has an account" and "has obtained something useful", and it is often where the largest share of acquired users is lost. Improving it by a few points has a knock-on effect on retention and revenue, without spending an extra euro on acquiring traffic.`,
    how: `The first step is to define the activation event in an observable way: not "understood the product", but a tracked action, for example "created the first project and invited a colleague within seven days". To find it you compare users who stay at 30 days with those who leave and look for the action that separates them most. Then you compute the share of new users in a cohort who perform the action within the chosen window, keeping the window fixed so you can compare different cohorts.`,
    example: `An invoicing software registers 2,000 new accounts in October. The analysis shows that those who issue their first invoice within three days have 30-day retention of 64%, against 18% for the others. With activation set as "first invoice within three days", October's rate is 640 out of 2,000, that is 32%. The team simplifies importing customers from the spreadsheet and in November the rate rises to 39%.`,
    formula: `activation rate = users who perform the key action within N days / new users in the cohort`,
    pitfalls: `Choosing an event that is too easy, such as "opened the app", inflates the rate without tying it to value. Choosing a window that is too wide hides the problem: if 40% activate after three months, the product has still lost half its users in the meantime. A third mistake is mixing cohorts from different channels: users from word of mouth and from paid campaigns activate differently and should be read separately.`,
    related: ['onboarding', 'time-to-value', 'retention-rate', 'cohort-analysis', 'funnel-analysis'],
  },

  'bounce-rate': {
    why: `A high bounce rate can mean the page does not answer what the user was looking for, that loading is slow or, on the contrary, that the content was so complete it did not require a second click. The number alone does not tell these cases apart, but it flags where to look. Understanding how it is calculated is the first step, because the definition has changed between versions of analytics tools and comparing old and new data leads to wrong conclusions.`,
    how: `In the classic definition it is the share of sessions with a single page view and no later interaction. In Google Analytics 4 the concept of an engaged session is used (at least ten seconds, a conversion or two page views) and the bounce rate is the complement of the engagement rate. It is read by landing page and by channel, never as a site-wide average, and is accompanied by engagement time and by the action expected on that page.`,
    example: `A guide published on the blog has 4,000 landing sessions and 3,000 bounces: the rate is 75%. For an article that answers a specific question it is not a negative figure, if the average reading time is four minutes. The pricing page, on the other hand, with the same 75% and fifteen seconds on page, signals a problem, because the expected action is to go on and make contact. The same value, in two contexts, leads to opposite decisions.`,
    formula: `bounce rate = sessions with a single interaction / total sessions`,
    pitfalls: `The main mistake is judging the metric without the page's purpose: a high value on an informational page is normal. A second mistake is comparing periods with different definitions (Universal Analytics and GA4 do not measure the same thing). Finally, the bounce rate is distorted by automatic or badly configured scroll events that record an interaction on every visit, making it drop without any real improvement in the experience.`,
    related: ['conversion-rate', 'funnel-analysis', 'heatmap', 'product-analytics'],
  },

  'cohort-analysis': {
    why: `An overall average mixes users who arrived at different times and had different experiences: if the product improves, the older, worse users drag the numbers down and hide the progress. Cohort analysis compares groups of users with the same starting date, so you can see whether those who arrive today behave better than those who arrived six months ago. It is the basic tool for measuring retention and for assessing the effect of a change over time.`,
    how: `You define the event that creates the cohort, for example first registration, and a unit of time, such as the week. Each row of the table is a cohort and each column is the period elapsed since birth: in the cell you put the share of the cohort's users who perform the return action in that period. It is read horizontally, to see how a cohort decays, and vertically, to compare different cohorts at the same point in their life.`,
    example: `The January cohort has 1,000 users: 400 return in week 1 (40%), 280 in week 4 (28%). The April cohort, after a new onboarding, has 1,200 users: 540 return in week 1 (45%) and 372 in week 4 (31%). The overall average of returns in May might on the other hand come out unchanged because of an inflow of new users: only the cohort table shows the real improvement.`,
    sql: `SELECT
    toStartOfWeek(first_seen) AS cohort_week,
    dateDiff('week', toStartOfWeek(first_seen), toStartOfWeek(event_date)) AS weeks_since,
    uniqExact(user_id) AS active_users
FROM (
    SELECT user_id, event_date, min(event_date) OVER (PARTITION BY user_id) AS first_seen
    FROM events
)
GROUP BY cohort_week, weeks_since
ORDER BY cohort_week, weeks_since;`,
    pitfalls: `Cohorts that are too small get chosen, and random variation looks like trends. A frequent mistake is comparing incomplete cohorts: the last row has fewer observed periods and must not be read next to the others without flagging it. Mixing users from very different channels in the same cohort hides the differences between them. Finally, defining the return too generously, for example any visit, inflates the values: the return action must represent the product's value.`,
    related: ['retention-rate', 'churn-rate', 'ltv', 'funnel-analysis', 'segmentation'],
  },

  'funnel-analysis': {
    why: `A site can have a 2% conversion rate and nobody knows which step limits it: the product page, the cart, the payment. Funnel analysis breaks the path to the goal into steps and measures how many users move from one to the next, turning an overall number into a map of the points of loss. It is a tool for deciding where to concentrate experiments: improving the weakest step has the highest return.`,
    how: `You define the steps as tracked events in an order, the starting population (who begins the path) and the time window within which each step must be completed. For each step you compute the number of users and the percentage relative to the previous step and to the first one. You compare segments, for example devices or channels, and look at the average time between steps. A strict funnel requires the exact order; a flexible one allows steps in a different order.`,
    example: `In a week 10,000 users view a product; 3,200 add it to the cart (32%); 1,440 start the payment (45% of the previous step); 960 complete the order (67%). The worst step in absolute terms is the first, but the one with the most room is the payment: on mobile 62% of the 600 users who start it drop off at the address form. Simplifying the form and bringing drop-off to 50% would give about 72 more orders a week.`,
    sql: `SELECT
    countIf(step >= 1) AS viewed,
    countIf(step >= 2) AS added_to_cart,
    countIf(step >= 3) AS started_checkout,
    countIf(step >= 4) AS purchased
FROM (
    SELECT user_id,
           windowFunnel(86400)(event_time,
               event_name = 'product_view',
               event_name = 'add_to_cart',
               event_name = 'begin_checkout',
               event_name = 'purchase') AS step
    FROM events
    WHERE event_date = yesterday()
    GROUP BY user_id
);`,
    pitfalls: `Measuring without a time window counts as conversions users who come back after months, or as drop-offs users who are still deciding. A recurring mistake is treating the funnel as a single path when users take many different ones: it is better read by segment. Drop-off also gets confused with loss of tracking: a step with sudden drops may be an event that is no longer sent. Finally, the funnel says where you lose people, not why: you need recorded sessions and interviews.`,
    related: ['conversion-rate', 'bounce-rate', 'cohort-analysis', 'activation-rate', 'a-b-testing'],
  },

  'dau-mau-ratio': {
    why: `Having a million monthly active users is less impressive if each one opens the app only once. The ratio of daily to monthly active users measures frequency of use, that is, how much of the monthly base comes back every day. A product with a high ratio has become part of people's habits; one with a low ratio is consulted only when needed, and this changes how it must be monetised and which growth goals make sense.`,
    how: `You take the average number of daily active users in a month and divide it by the monthly active users of the same month, with the same definition of "active" (an action that brings value, not a mere open). The result is read as the share of days, on average, on which a monthly user is present: 20% equals about six days out of thirty. It is computed by segment and by cohort and accompanied by the distribution of active days per user, which says more than the average.`,
    example: `A meditation app has 400,000 monthly active users and an average of 100,000 active a day: the ratio is 25%, about seven active days a month per user. A messaging app with 400,000 monthly and 280,000 daily reaches 70%. For the first, a sensible goal is to raise the ratio from 25% to 30% with reminders and streaks of consecutive days; for the second the ratio is already close to its maximum and growth depends on increasing users.`,
    formula: `DAU/MAU = average daily active users in the month / monthly active users`,
    sql: `SELECT
    d.month,
    m.mau,
    round(avg(d.dau)) AS avg_dau,
    round(avg(d.dau) / m.mau * 100, 1) AS dau_mau_pct
FROM (
    SELECT toStartOfMonth(event_date) AS month, event_date, uniqExact(user_id) AS dau
    FROM events WHERE event_name = 'key_action'
    GROUP BY month, event_date
) d
JOIN (
    SELECT toStartOfMonth(event_date) AS month, uniqExact(user_id) AS mau
    FROM events WHERE event_name = 'key_action'
    GROUP BY month
) m USING (month)
GROUP BY d.month, m.mau
ORDER BY d.month;`,
    pitfalls: `Choosing an activity event that is too easy, such as an app open generated by a notification, inflates the ratio without indicating real use. Another mistake is comparing products with naturally different frequency of use: a tax-return service will never have a high ratio, and is not wrong for that. Finally, the average hides polarisation: 25% can come from a few very assiduous users and a large majority who pass through once.`,
    related: ['retention-rate', 'product-analytics', 'kpi', 'north-star-metric', 'activation-rate'],
  },
};

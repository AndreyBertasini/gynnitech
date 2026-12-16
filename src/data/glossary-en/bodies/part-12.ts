import type { TermBody } from '../../../lib/glossary';

/** English glossary, batch 12: product analytics, tracking, segmentation, schema design and research. Hand-written translation of the Italian bodies. */
export const bodiesEn12: Record<string, TermBody> = {
  'product-analytics': {
    why: `Website and marketing analyses tell you where people come from; product analytics tells you what they do once inside. It is the discipline that turns user actions into decisions about what to build, improve or remove: which features are really used, where people get stuck, what distinguishes those who stay from those who leave. Without it, product priorities are decided by the opinions of whoever speaks loudest in the meeting.`,
    how: `You track a limited set of events tied to value actions, with the properties to segment them and a stable user identifier. There are four basic analyses: funnels (where people are lost as they move through a journey), cohort retention (who comes back and when), paths (what users do between one action and the next) and feature adoption (how many use it and how often). You link behaviours to outcomes, such as activation and revenue, and verify hypotheses with experiments. Results go into regular reviews with the product team.`,
    example: `A project management app has 12 main features. The analysis shows that 3 are used by 85% of active users and 4 by fewer than 3%. Those who use the "recurring tasks" feature within the first week have a 60-day retention of 61%, against 33% for the others, but only 9% discover it. The team makes it visible at onboarding and the discovery share rises to 27%. The four almost ignored features are simplified or removed, reducing maintenance.`,
    sql: `SELECT
    feature,
    uniqExact(user_id) AS users,
    round(users / (SELECT uniqExact(user_id) FROM events WHERE event_date >= today() - 28) * 100, 1) AS adoption_pct
FROM events
WHERE event_date >= today() - 28
  AND event_name = 'feature_used'
GROUP BY feature
ORDER BY users DESC;`,
    pitfalls: `The main mistake is counting how much a feature is used without asking whether it produces value: high usage can indicate a confusing path. Another is analysing without a question, exploring the data until a random pattern appears. Correlation and cause get confused: those who use a feature may already be more motivated, and only an experiment clarifies it. Finally, quantitative data tells you what happens, not why: it must be paired with interviews and observed sessions to understand the reasons behind behaviours.`,
    related: ['funnel-analysis', 'cohort-analysis', 'retention-rate', 'activation-rate', 'tracking-plan'],
  },

  segmentation: {
    why: `The same message for everyone works for a few and leaves the others indifferent, and an average over the whole base hides both the most valuable customers and those at risk. Segmentation divides a population into groups with similar characteristics or behaviours, so as to treat them differently and read the data more precisely. It makes sense only if the groups are distinct from each other, large enough to matter and reachable with different actions.`,
    how: `You can segment in three main ways: by characteristics (country, age, company size), by behaviour (purchase frequency, features used, recency) or by need (the job the customer wants to get done). A classic method for customers is RFM analysis, which combines recency, frequency and monetary value. Statistical methods, such as clustering, find groups from the data. For each segment you define size, value and specific actions, and verify with a test that differentiated treatment brings an improvement.`,
    example: `A shop divides customers with RFM into four groups: loyal (9% of the base, 41% of revenue), occasional (35%, 33%), dormant (38%, 14%) and new (18%, 12%). A reactivation email with a discount to the dormant ones gets 1.8% purchases, while the same offer to the loyal ones only cannibalises purchases that were already expected. For the loyal ones, early access to new products brings a 6% increase in average spend. The same budget, directed by segment, yields about double.`,
    sql: `SELECT
    customer_id,
    dateDiff('day', max(order_date), today()) AS recency_days,
    count() AS frequency,
    sum(amount_eur) AS monetary,
    ntile(4) OVER (ORDER BY recency_days DESC) AS r_score
FROM orders
GROUP BY customer_id;`,
    pitfalls: `Creating too many segments, each too small to be measured or to justify a dedicated action. Another mistake is basing the groups on demographic characteristics that do not change behaviour: two customers of the same age can have opposite needs. People forget that segments change: a loyal customer can become dormant, so they must be recomputed. Finally, studying many segments after an experiment to find where the effect works produces false positives: subgroups must be defined beforehand.`,
    related: ['dimensions', 'cohort-analysis', 'jtbd', 'cdp', 'a-b-testing'],
  },

  'server-side-tracking': {
    why: `Browser tracking loses data: ad and tracking blockers, browser restrictions on cookies and interrupted connections reduce the recorded events, by up to a quarter in some segments. Sending events from the company's server to the analytics platform's server increases reliability and control: the company decides what is transmitted and to whom, and the most important events, such as a payment, are recorded when they really happen.`,
    how: `The site or app sends events to an endpoint controlled by the company, on its own domain, which validates them, enriches them with reliable data and forwards them to analytics and advertising tools. Purchases can be sent directly from the order management system, with correct amounts and no duplicates. Identifiers are used to deduplicate when the same event also arrives from the browser. The user's consent remains necessary and must also be applied on the server side, together with removal of unnecessary data before sending.`,
    example: `An e-commerce compares the platform's orders with those recorded by the browser: 1,000 real orders, 810 tracked browser-side. By adding sending from the server at order confirmation, with an identifier to avoid double counting, it reaches 985 tracked orders out of 1,000 (98.5%), and the amounts match accounting. The advertising platforms, receiving more conversions, optimise campaigns better, and the estimated cost per purchase falls by 12%.`,
    pitfalls: `Considering it a way around consent: server-side tracking is still processing of personal data, and without a legal basis it is unlawful. Another mistake is sending everything to the server: you need to filter and minimise the data before transmitting it. If events sent from both the browser and the server are not deduplicated, conversions are counted twice. Finally, the infrastructure must be run: a tracking server that goes down loses events, so you need monitoring, sizing and a recovery plan.`,
    related: ['precision-tracking', 'tracking-plan', 'gdpr', 'first-party-data', 'attribution-models'],
  },

  'snowflake-schema': {
    why: `In the star model, a dimension such as product contains category and department in a single table, repeating the same values thousands of times. The snowflake schema normalises these repetitions by splitting the dimension into linked tables. It reduces redundancy and simplifies maintenance, when an attribute such as a category name changes, but adds joins to queries. It is a compromise, useful when hierarchies are wide and change often.`,
    how: `You start from a fact table with the measures (amounts, quantities) and the keys to the dimensions. Unlike the star, the dimensions are normalised into several levels: the product points to a category table, which points to a department table. Queries traverse the chain with multiple joins to bring back the attributes. You check that keys are unique and that there are no orphan references. Modern engines handle joins well, but to reduce their cost you can materialise flattened views for the most frequent analyses.`,
    example: `A catalogue has 200,000 products, 400 categories and 12 departments. In a denormalised dimension each product repeats the category and department name: to rename a category you update on average 500 rows. In the snowflake schema the name sits in a single row of the categories table, and the change is immediate and consistent. The cost is one more join in queries: on 480 million orders it adds about 0.3 seconds, acceptable for a dimension that changes often.`,
    sql: `SELECT d.department_name, c.category_name, sum(f.amount_eur) AS revenue
FROM fact_sales f
JOIN dim_product p ON p.product_id = f.product_id
JOIN dim_category c ON c.category_id = p.category_id
JOIN dim_department d ON d.department_id = c.department_id
GROUP BY d.department_name, c.category_name
ORDER BY revenue DESC;`,
    pitfalls: `Normalising on principle, with no real benefit, makes queries longer and slower: in columnar warehouses the space saved is minimal. Another mistake is creating deep chains of dimensions that analysts cannot use without help. People forget that joins increase the risk of duplicating rows if keys are not unique. Finally, the choice between star and snowflake should not be considered final: many teams start from the star and normalise only the dimensions that require it.`,
    related: ['star-schema', 'dimensions', 'data-warehouse', 'granularity', 'olap'],
  },

  'tracking-plan': {
    why: `When every developer chooses event names on their own, after a year "signup", "SignUp" and "user_registered" all exist and nobody knows which to use. The tracking plan is the document that says which events are collected, when they fire and with which properties. It is the agreement between whoever decides what to measure, whoever implements and whoever analyses, and the main reason why the data of a tidy company can be compared over time while that of another cannot.`,
    how: `For each event you record name, description, exact moment of sending, platform, properties with type and allowed values, and owner. You adopt a single naming convention, for example object and past-tense verb ("order_completed"). The plan is kept in a shared place, a spreadsheet or a dedicated tool, and every change goes through a review. The plan is linked to the implementation with automated tests, which check during development that the events sent match. Events that nobody uses are removed.`,
    example: `A plan lists 34 events. For "checkout_started": it fires when the user opens the payment page with at least one product in the cart; properties cart_value (number, euros), item_count (integer), coupon_applied (boolean); owner the cart team. When a new developer introduces "begin_checkout" with different properties, the automated test fails because the event is not in the plan, and the discussion happens before release, not three months later, when the reports do not add up.`,
    pitfalls: `A plan written once and never updated becomes more misleading than having none. Another mistake is including too many events, losing sight of those that matter: every event has an implementation and maintenance cost. Consent and privacy data are left out, yet they must be part of the plan: which events require consent and which properties contain personal data. Finally, without an owner of the plan nobody defends it against exceptions.`,
    related: ['precision-tracking', 'event-properties', 'user-properties', 'server-side-tracking', 'data-contract'],
  },

  'usability-testing': {
    why: `Teams that design a product know too well how it works to see what is confusing for others. A usability test puts real people in front of the product with tasks to perform and observes where they get stuck. A few participants are enough to uncover most of the most serious problems, and the cost is a fraction of developing a feature that nobody can use. It is the practice with the best ratio of effort to information in all of user research.`,
    how: `You define three to five realistic tasks, phrased as goals and not as instructions ("find a way to change the booking date"). You recruit participants similar to real users, usually five to eight per round. During the session you ask them to think aloud, and the facilitator observes without helping. You record success rate, time, errors and comments. You group problems by severity and frequency and propose fixes. You repeat with the improved version, because the problems hidden by the first ones emerge in the second round.`,
    example: `A team tests the new booking flow with six users and four tasks. In the task "change the booking date", five out of six do not find the button, hidden in a menu with an unclear icon: success rate 17%. The team moves it to the booking page with the label "Change date". After the fix, a new round with six users reaches 83% success and an average time that drops from 94 to 21 seconds, an improvement that no data analysis would have explained.`,
    pitfalls: `Guiding participants with questions that suggest the answer ("Can't you find the button at the top right?") invalidates the test. Another mistake is recruiting colleagues or friends, who know the product or want to please. Preference gets confused with usability: asking "do you like it?" is less useful than observing whether they succeed. Tests are run too late, when changing is expensive: paper or rough digital prototypes let you try ideas very early. Finally, the findings must be taken up by those who decide.`,
    related: ['ux-research', 'sus', 'heatmap', 'card-sorting', 'onboarding'],
  },

  'user-properties': {
    why: `Knowing that "100,000 users completed the purchase" is less useful than knowing which country they live in, which plan they have and which channel they came from. User properties are the attributes that describe who performs the actions and let you compare groups without reconstructing the information every time. They are the basis for segmenting analyses, personalising the experience and reading experiment results by user type.`,
    how: `You distinguish stable properties (country, language, registration date, acquisition channel) from those that change (plan, subscription status, number of orders). They are assigned to the user, not to the single event, and updated when they change, preserving the history of values where needed. They are defined in the tracking plan with type and allowed values. For sensitive properties, or those that directly identify the person, minimisation and consent apply. Analytics tools link them to all events of the same user.`,
    example: `A service sets five properties: plan ("free", "basic", "pro"), country, acquisition channel, registration date and industry. In the retention analysis it discovers that users who arrived through word of mouth have a 90-day retention of 52%, those from paid advertising 24%, and that the "pro" plan has a retention of 81%. Without these properties it would have seen a single average curve at 33%, with no useful information for distributing the acquisition budget.`,
    pitfalls: `Saving a changing property as if it were stable: if the plan is overwritten, historical analysis attributes to a "pro" customer actions taken when they were on the free plan. Another mistake is using free-form or inconsistent values ("Italia", "IT", "italy") that split the groups. Personal properties that serve no decision are collected, increasing legal risks. Finally, computed properties, such as customer value, must be updated regularly, otherwise you segment users with months-old information.`,
    related: ['event-properties', 'tracking-plan', 'segmentation', 'pii', 'cdp'],
  },

  'ux-research': {
    why: `A product built on internal opinions alone mirrors the habits of the team, not those of the users. User experience research systematically collects information about who uses the product, what they are trying to achieve and where they run into difficulties. It avoids investing months in features nobody wants and brings to data analysis the context that was missing: numbers tell you what happens, research explains why.`,
    how: `Methods split along two axes. Qualitative ones (interviews, field observation, usability tests) answer "why" with few participants; quantitative ones (surveys, data analysis, A/B tests) answer "how much" with many. You choose the method from the question: understanding a new problem calls for interviews, comparing two solutions a test, measuring how widespread a need is a survey. You plan goal, participants and questions, analyse the results looking for recurring patterns and translate them into decisions, not into a report nobody reads.`,
    example: `The team of an expense management app sees in the data that 60% of users stop after the first week. Eight interviews with former users show that many do not understand how to link the bank account and fear for security. A survey of 1,200 users confirms: 47% cite trust as a barrier. The team adds security explanations and a manual entry option. Drop-off in the first week falls from 60% to 48%.`,
    pitfalls: `Asking users what they would like instead of observing what they do: they often cannot predict their own behaviour. Another mistake is generalising from a few cases: eight interviews identify themes, not frequencies. Research is done with no linked decision, producing knowledge that changes nothing. Another risk is confirmation: looking in the answers for what you already think. Finally, research does not replace judgement: it provides evidence on which to decide, and the decisions remain the team's.`,
    related: ['usability-testing', 'jtbd', 'card-sorting', 'sus', 'product-analytics'],
  },
};

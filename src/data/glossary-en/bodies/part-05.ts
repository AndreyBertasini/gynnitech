import type { TermBody } from '../../../lib/glossary';

/** English glossary, batch 5: revenue, acquisition and retention metrics. Hand-written translation of the Italian bodies. */
export const bodiesEn05: Record<string, TermBody> = {
  arpu: {
    why: `Total revenue can grow because more customers arrive or because each one spends more, and the two causes call for opposite decisions. ARPU isolates the second: it tells you how much an active user is worth on average in a period. It is the missing piece for going from the number of users to the value of the business, and it is one of the ingredients of the lifetime value calculation.`,
    how: `You divide the period's revenue by the number of active users in the same period, using the same definition of "active" everywhere for the denominator. It pays to compute it by segment (plan, country, acquisition channel), because the overall average hides strong differences. If you want ARPPU, you divide by paying users only. Always state the period (monthly or annual) and whether revenue is gross or net of discounts and VAT.`,
    example: `A service has 20,000 active users in October and 150,000 euros of revenue: ARPU is 7.50 euros. Segmenting, the free ad-supported plan generates 1.00 euro per user on 14,000 users (14,000 euros) and the paid plan 22.67 euros per user on 6,000 users (136,000 euros). The average figure describes neither group: the pricing decision is made by looking at the two segments.`,
    formula: `ARPU = revenue for the period / active users for the period`,
    sql: `SELECT
    toStartOfMonth(event_date) AS month,
    sum(revenue_eur) AS revenue,
    uniqExact(user_id) AS active_users,
    round(sum(revenue_eur) / uniqExact(user_id), 2) AS arpu
FROM user_daily_activity
WHERE event_date >= '2026-01-01'
GROUP BY month
ORDER BY month;`,
    pitfalls: `Changing the definition of active user between one month and the next moves ARPU without anything having changed in the business. A second mistake is looking at the ARPU of a single average when the user mix changes: a campaign that brings many free users lowers the average even if the value of paying customers grows. Finally, ARPU is not a margin: high revenue with equally high service costs does not make the customer profitable. That is why, before using it to decide prices or acquisition budgets, you pair it with margin per user and the length of the relationship, which together say how much an average customer is really worth.`,
    related: ['ltv', 'mrr', 'unit-economics', 'churn-rate'],
  },

  arr: {
    why: `In subscription businesses last year's revenue says little about next year's: what counts is the recurring part already under contract. ARR turns contracts into a single annualised figure, comparable across quarters and across companies. That is why it is the most quoted measure in SaaS company valuations and growth plans, and for the same reason it must be defined carefully: small counting choices move the number a lot.`,
    how: `You add up the annual values of the recurring contracts active on the measurement date; monthly contracts are multiplied by twelve. Non-recurring items are left out, such as one-off consulting, set-up fees and variable usage that is not guaranteed. You usually also track the change in ARR by components: new, expansion (upgrades), contraction (downgrades) and loss (cancellations). This breakdown says whether growth comes from acquisition or from the existing base.`,
    example: `A company has 120 customers at 1,200 euros a year and 30 customers at 400 euros a month. ARR is 120 x 1,200 + 30 x 400 x 12, that is 144,000 + 144,000 = 288,000 euros. In a quarter it signs new contracts worth 30,000 euros, gets upgrades worth 12,000, loses 9,000 to cancellations and 3,000 to downgrades: the final ARR is 288,000 + 30,000 + 12,000 - 9,000 - 3,000 = 318,000 euros, a growth of 10.4% in the quarter.`,
    formula: `ARR = sum of the annualised recurring revenue of active contracts`,
    pitfalls: `The classic mistake is including non-recurring revenue, for example an implementation project, and presenting an inflated ARR. A second mistake is counting a signed but not yet active contract as if it were already running, or continuing to count a customer who has cancelled but still has paid months. Finally, annualising an exceptional month (a usage spike) turns an event into a trend: only genuinely recurring flows should be annualised. It also helps to keep contractual ARR, signed, separate from what is actually invoiced: the difference shows how much of the declared value is still waiting to be activated.`,
    related: ['mrr', 'churn-rate', 'ltv', 'unit-economics'],
  },

  mrr: {
    why: `Whoever sells subscriptions does not have linear revenue, but a base of revenue that repeats every month and changes through new sales, upgrades, reductions and cancellations. Monthly recurring revenue captures this base in a single normalised number, comparable from one month to the next. It is more useful than cash revenue because it is not affected by prepaid or annual payments, and because its change breaks down into causes that call for different actions.`,
    how: `You add up the monthly revenue of active contracts, converting annual subscriptions into twelfths and quarterly ones into thirds. Consulting, one-off set-up fees and non-recurring usage are left out. The monthly change is recorded as the sum of four components: new MRR (new customers), expansion (upgrades), contraction (downgrades) and loss (cancellations). The sum of the four gives the net change. You also track the monthly growth rate and, for existing customers, the net revenue retention rate.`,
    example: `At the start of the month MRR is 80,000 euros. During the month: new customers worth 7,500 euros, upgrades worth 2,400, downgrades worth 900 and cancellations worth 3,200. The net change is 7,500 + 2,400 - 900 - 3,200 = 5,800 euros, and final MRR is 85,800 euros, +7.25%. The net revenue retention of existing customers is (80,000 + 2,400 - 900 - 3,200) / 80,000 = 97.9%: the existing base almost holds, and growth depends on new customers.`,
    formula: `MRR = sum of the monthly recurring revenue of active contracts`,
    pitfalls: `Counting customers on a free trial or contracts not yet active in MRR inflates it. Another mistake is including non-recurring amounts, such as a start-up project. Converting an annual subscription with a large introductory discount into twelfths without flagging it leads to overestimating the value after renewal. Finally, MRR is not accounting revenue and does not match cash: it must be reconciled with the accounts, which follow different accrual rules.`,
    related: ['arr', 'churn-rate', 'arpu', 'ltv', 'unit-economics'],
  },

  cac: {
    why: `A company can grow fast and lose money on every new customer without noticing, if it only looks at the number of sign-ups. Customer acquisition cost puts side by side what you spend to win a customer and what that customer returns over time. On its own it says little; compared with the customer's value over time it decides whether a channel can be scaled or should be switched off, and it is the figure an investor asks for first.`,
    how: `You add up the period's acquisition costs: paid media, marketing and sales salaries and tools, agencies, events. You divide by the number of new customers acquired in the same period. It is worth computing two versions: "blended" CAC, over all new customers, and "paid" CAC, which divides advertising spend alone by the customers attributed to paid channels. To decide the budget you track it by channel and compare it with the payback period, that is, how many months of margin it takes to repay it.`,
    example: `In a quarter a software company spends 60,000 euros on advertising, 30,000 on marketing team salaries and 10,000 on tools, for a total of 100,000 euros, and acquires 250 new customers: blended CAC is 400 euros. Each customer brings 50 euros of gross margin a month, so payback takes eight months. If paid search alone costs 55 euros per lead with a 10% conversion to customer, its CAC is 550 euros, higher than the average: worth checking before increasing the budget.`,
    formula: `CAC = sales and marketing costs for the period / new customers acquired in the period`,
    pitfalls: `The most common mistake is excluding salaries and counting only advertising, getting a CAC that looks nice and is unrealistic. A second mistake is measuring the wrong period: if the sales cycle lasts three months, this month's spend produces next quarter's customers, and dividing within the same month distorts the ratio. Finally, an average CAC hides the channels: a cheap channel whose customers leave early is less worthwhile than a more expensive one with loyal customers.`,
    related: ['ltv', 'unit-economics', 'roas', 'churn-rate', 'attribution-models'],
  },

  ltv: {
    why: `Knowing how much it costs to acquire a customer is not enough to decide whether it pays: you need to know what the customer is worth over time. Lifetime value estimates the revenue, or better the margin, a customer will generate over the whole relationship, and lets you set how much it is reasonable to spend to get them. The ratio with acquisition cost is the most used number for deciding whether a channel or a whole business can grow sustainably.`,
    how: `The simplest calculation multiplies the average monthly margin per customer by the expected average lifetime, which is the inverse of the churn rate. A more accurate version adds up the monthly margins of a cohort over its whole observed history and estimates the tail with a decay model. It is computed by acquisition segment and by plan, and uses gross margin, not revenue, to avoid overestimating. For budget decisions you discount future value and stick to a realistic horizon, for example 24 or 36 months.`,
    example: `A service has average revenue of 30 euros a month per customer, a gross margin of 70% (21 euros) and monthly churn of 4%. Expected lifetime is 1 / 0.04 = 25 months, so LTV is 21 × 25 = 525 euros. With an acquisition cost of 150 euros the LTV/CAC ratio is 3.5: healthy. If the fastest channel brings customers with 8% churn, LTV falls to 262 euros and the ratio to 1.75, below the threshold many consider prudent (3).`,
    formula: `LTV = monthly margin per customer x (1 / monthly churn rate)`,
    pitfalls: `Using revenue instead of margin inflates the value and leads to overspending on acquisition. Another mistake is applying an average churn to very different customers: the first months have higher churn and then it stabilises. Projecting ten years from six months of data is a fragile estimate: better to stop at the observable horizon. Finally, the LTV of an old cohort says nothing about today's if the product, price or channels have changed: it must be recomputed on recent cohorts.`,
    related: ['cac', 'churn-rate', 'arpu', 'unit-economics', 'cohort-analysis'],
  },

  roas: {
    why: `An advertising campaign that generates 10,000 euros of sales looks like a success until you find out it cost 9,000. Return on ad spend relates the revenue attributed to a campaign to what was spent to run it, and lets you compare channels and ads in a uniform way. It is the operating metric of paid marketing, useful for deciding which campaigns to expand and which to stop, as long as it is read with attention to its limits.`,
    how: `You divide the revenue attributed to the campaign by the advertising spend, in the same period and with the same attribution model. The result is expressed as a multiple: 4 means four euros of revenue for one euro spent. To decide whether it is enough you compute the break-even value: if gross margin is 40%, you need a ROAS of at least 2.5 just to cover product costs, before any other cost. You analyse it by campaign, audience and creative, taking into account the attribution window and conversion times.`,
    example: `A campaign spends 8,000 euros and the platform attributes 36,000 euros of revenue: ROAS 4.5. The product's gross margin is 35%, so the margin generated is 12,600 euros, against 8,000 of spend: a contribution of 4,600 euros remains. A second campaign has ROAS 3.0 with 5,000 euros of spend: it generates 15,000 euros of revenue and 5,250 of margin, just above the spend. The break-even ROAS is 1 / 0.35 = 2.86: the second campaign is on the threshold and needs re-examining.`,
    formula: `ROAS = revenue attributed to the campaign / advertising spend`,
    pitfalls: `Platform ROAS tends to overestimate, because it attributes to the campaign sales that would have happened anyway, especially on audiences that are already customers or on brand searches. A second mistake is ignoring margin: the same ROAS is a success with a 70% margin and a loss with 25%. Campaigns with different attribution windows get compared. Finally, optimising ROAS alone can reduce growth, because it pushes you to target the easiest audience; you also need to look at incremental revenue.`,
    related: ['roi', 'cac', 'attribution-models', 'conversion-rate', 'unit-economics'],
  },

  roi: {
    why: `Before investing in a project, an activity or a tool, you need to know whether what you get exceeds what you spend. Return on investment expresses this comparison as a percentage and is the most general and best-known metric for judging economic convenience. Its strength is simplicity, which is also its limit: on its own it ignores timing, risk and what would have been obtained anyway, so it must be accompanied by other measures.`,
    how: `You subtract the cost of the investment from the gain that results and divide by the cost. The gain must be measured consistently, usually as incremental net margin or benefit, that is, what you get on top of the scenario without the investment. All costs are included, staff, tools and time. For projects lasting more than a year you also assess the payback period and the net present value, which take into account when the flows arrive. Assumptions and a range of uncertainty are stated.`,
    example: `A company invests 40,000 euros in a recommendation system: 30,000 for development and 10,000 of running costs in the first year. A controlled test shows a margin increase of 70,000 euros over the same period. ROI is (70,000 - 40,000) / 40,000 = 75%. The payback period is about seven months. Had the test measured 52,000 euros, ROI would be 30%: still positive, but less convincing than other lower-risk projects.`,
    formula: `ROI = (net gain from the investment - cost of the investment) / cost of the investment`,
    pitfalls: `Attributing to the investment the whole observed increase, even what would have come anyway: without a comparison with a control group the gain is overestimated. Another mistake is forgetting indirect costs, such as the team's time. ROI of projects with different durations gets compared, favouring short ones. Revenue is used instead of margin, showing better results than the real ones. Finally, the highest ROI does not always coincide with the best choice: a small project with a high ROI may be worth less than a large one with a lower ROI.`,
    related: ['roas', 'unit-economics', 'cac', 'ltv', 'a-b-testing'],
  },

  'unit-economics': {
    why: `A growing company can lose money on every customer without the accounts showing it, as long as revenue grows faster than losses. Unit economics analysis looks at the single customer, order or product: how much revenue it brings, what costs it generates, how much margin is left. It answers the question that matters before scaling, whether selling more improves the accounts or worsens them. That is why it is the first tool used by investors and growth teams.`,
    how: `You choose the unit (customer, order, subscription) and compute revenue and direct costs per unit: product cost, shipping, fees, support. The contribution margin is what is left after variable costs. You add the acquisition cost and the customer's value over time, and look at the ratio between the two and the payback period. You analyse by segment and channel, because averages hide profitable units and loss-making ones, and check how sensitive the conclusions are to changes in price, costs and churn.`,
    example: `A delivery service has orders of 40 euros. Costs per order: product 22, delivery 7, payment 1, support 1.50: the contribution margin is 8.50 euros. A customer places 6 orders on average, for 51 euros of margin, but costs 60 euros to acquire: it loses 9 euros. With a free-shipping threshold that brings the average order value to 47 euros and reduces below-cost deliveries, the margin per order rises to 11.80 euros and that of the customer to 70.80 euros (6 orders): against the 60 euros of acquisition the contribution becomes positive, +10.80 euros per customer.`,
    formula: `contribution margin per unit = revenue per unit - variable costs per unit`,
    pitfalls: `Computing unit economics on averages hides that some segments earn and others lose: the decision depends on the distribution. A common mistake is ignoring the less obvious variable costs, such as returns, fees and support. Contribution margin gets confused with profit: fixed costs must be covered by volume. Finally, optimistic assumptions on repeat purchases and churn lead to plans where unit economics work only on paper: assumptions must be verified on real cohorts.`,
    related: ['cac', 'ltv', 'arpu', 'roi', 'churn-rate'],
  },

  'churn-rate': {
    why: `A subscription that loses customers is a leaky bucket: as long as new customers outnumber lost ones, growth hides the problem, then it stops. The churn rate quantifies the loss and almost alone determines the value of a customer over time, because the average length of the relationship is its inverse. Reducing it by one percentage point is often worth more than acquiring another point of customers.`,
    how: `You count how many customers active at the start of the period ceased to be so by the end of the same period and divide by the initial customers. New arrivals in the period are not included in the denominator. There is also revenue churn, more useful for contracts of different value, which adds up the amounts lost. It is read by acquisition cohort and by segment, because newly arrived customers and long-standing ones behave very differently, and is accompanied by the cancellation reasons collected.`,
    example: `At the start of the month a service has 5,000 customers and 175 cancel by month end: monthly churn is 3.5%. The expected average lifetime of a customer is about 1 / 0.035, that is 28.6 months. If the team reduces churn to 2.5% with a subscription pause offer, expected lifetime rises to 40 months: the same customer is worth about 40% more, without changing the price.`,
    formula: `monthly churn = customers lost in the month / customers active at the start of the month`,
    sql: `SELECT
    m AS month,
    countIf(started_at < m AND (churned_at IS NULL OR churned_at >= m)) AS active_at_start,
    countIf(started_at < m AND churned_at >= m AND churned_at < addMonths(m, 1)) AS churned,
    round(churned / active_at_start * 100, 2) AS churn_pct
FROM customers
ARRAY JOIN arrayMap(i -> addMonths(toDate('2026-01-01'), i), range(12)) AS m
GROUP BY m
ORDER BY m;`,
    pitfalls: `Dividing customers lost by the end-of-period total, including new arrivals, artificially lowers the value. Another mistake is comparing monthly churn with annual churn as if they were the same quantity: 3% monthly is equivalent to about 31% a year, not 36%. Finally, the average rate hides when the loss happens: if most customers leave in the first four weeks, the problem is onboarding, not long-term satisfaction.`,
    related: ['retention-rate', 'ltv', 'cohort-analysis', 'mrr', 'cac'],
  },

  'retention-rate': {
    why: `Acquiring users who then disappear is like filling a bath with the plug out. The retention rate measures how many users keep using the product after a certain time and is considered the most reliable signal of real value: no campaign makes people who do not need the product come back for long. A curve that flattens out indicates there is a group of loyal customers to build on, one that falls to zero indicates a fundamental problem.`,
    how: `You define the starting event (for example sign-up), the event that counts as a return (a valuable action, not a mere open) and the period. For each cohort you compute the share of users who perform the return action on day or week N after the start. You use "classic" retention (active exactly on day N) or "range" retention (active at any time from day N onwards), depending on the type of product. You compare the curves of different cohorts and observe where the curve levels off.`,
    example: `Of 2,000 users registered in a week, 760 return in week 1 (38%), 540 in week 4 (27%) and 500 in week 12 (25%). The curve flattens around 25%: there is a stable core. A later cohort, after the onboarding improvement, has 45% at week 1 and 31% at week 12. This six-point shift in the loyal core weighs far more than the 7% improvement at one week, because it determines long-term value.`,
    formula: `retention on day N = cohort users active on day N / cohort users`,
    sql: `SELECT
    dateDiff('week', cohort_week, activity_week) AS week_n,
    uniqExact(user_id) AS retained
FROM (
    SELECT user_id,
           toStartOfWeek(min(event_date) OVER (PARTITION BY user_id)) AS cohort_week,
           toStartOfWeek(event_date) AS activity_week
    FROM events
    WHERE event_name = 'key_action'
)
GROUP BY cohort_week, week_n
ORDER BY cohort_week, week_n;`,
    pitfalls: `Choosing a return event that is too easy inflates the curve without tying it to value. Another mistake is comparing cohorts of different ages: the latest cohort has not yet lived the later weeks. An average that mixes very different users gets used and hides the segment that works. Retention gets confused with frequency of use: a customer can stay but use little. Finally, the retention of a subscription product and that of an occasional-use one are not comparable: the good threshold depends on the natural frequency of use.`,
    related: ['cohort-analysis', 'churn-rate', 'activation-rate', 'dau-mau-ratio', 'ltv'],
  },

  'conversion-rate': {
    why: `Bringing more visitors to the site costs money; getting a larger share of those already there to complete the desired action costs much less. The conversion rate measures how much of the traffic reaches the goal and is therefore the starting point of almost all optimisation work. An increase from 2% to 2.5% is equivalent to having 25% more traffic, without paying for it.`,
    how: `You divide the number of conversions by the number of units that could have converted, choosing both numerator and denominator with care: sessions, users or unique visitors? A purchase or a qualified lead? The choice changes the value, even a lot, so it must be fixed and documented. You compute it by channel, device and entry page, where the differences are large, and track it over time with confidence intervals, because with few conversions the fluctuations are random.`,
    example: `A site has 80,000 sessions a month and 1,600 orders: the conversion rate is 2.0%. From mobile come 56,000 sessions with 840 orders (1.5%), from desktop 24,000 sessions with 760 orders (3.2%). The 2.0% average hides a difference that shows where to work: bringing mobile to 2% would give 280 more orders a month, with the same traffic and the same budget.`,
    formula: `conversion rate = conversions / sessions (or users) in the same period`,
    sql: `SELECT
    device_category,
    count() AS sessions,
    countIf(has_purchase) AS orders,
    round(orders / sessions * 100, 2) AS cr_pct
FROM sessions
WHERE session_date >= today() - 30
GROUP BY device_category
ORDER BY sessions DESC;`,
    pitfalls: `Comparing rates with different denominators, for example sessions in one month and users in another, produces apparent differences. A second mistake is optimising the rate alone at the expense of value: lowering the price increases conversions and can reduce overall revenue. Time must also be considered: if the purchase takes days, a rate computed too early underestimates the real result. Finally, an increase observed without a controlled test may be due to a change in the traffic mix.`,
    related: ['funnel-analysis', 'a-b-testing', 'bounce-rate', 'attribution-models', 'activation-rate'],
  },
};

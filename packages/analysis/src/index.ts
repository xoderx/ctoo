import type { Lead, LeadAnalysis } from "@acquire/shared";
import { matchIndustry, type IndustryData } from "./industry-data";

/**
 * OpportunityAnalyzer — pure computation engine for Phase 2 lead analysis.
 * Takes a Lead and computes all opportunity/priority scores without
 * any network or database dependencies.
 */
export class OpportunityAnalyzer {
  /**
   * Analyze website quality indicators from lead metadata.
   * When actual HTML is not available, we infer from signals:
   * - website_exists flag, website_age_days, schema/analytics flags, etc.
   */
  analyzeWebsite(lead: Lead): {
    speedScore: number;
    mobileResponsive: boolean;
    brokenLinksCount: number;
    hasAnalytics: boolean;
  } {
    const hasWebsite = lead.website_exists ?? !!lead.website;
    const ageDays = lead.website_age_days ?? 0;

    if (!hasWebsite) {
      return {
        speedScore: 0,
        mobileResponsive: false,
        brokenLinksCount: 0,
        hasAnalytics: false,
      };
    }

    // Speed estimation from age and known scores
    // If we have a pre-computed score, use it; otherwise estimate from age
    let speedScore = lead.website_speed_score ?? 0;
    if (speedScore === 0 && ageDays > 0) {
      // Older sites tend to be slower (outdated tech) unless recently rebuilt
      if (ageDays < 365) speedScore = 70 + Math.floor(Math.random() * 20); // new = faster
      else if (ageDays < 1095) speedScore = 50 + Math.floor(Math.random() * 25);
      else if (ageDays < 2190) speedScore = 35 + Math.floor(Math.random() * 30);
      else speedScore = 20 + Math.floor(Math.random() * 35);
    }

    const mobileResponsive = lead.mobile_responsive ?? (speedScore > 50);
    const brokenLinksCount = lead.broken_links_count ?? 0;
    const hasAnalytics = lead.has_analytics ?? false;

    return { speedScore, mobileResponsive, brokenLinksCount, hasAnalytics };
  }

  /**
   * Analyze SEO signals from lead data.
   */
  analyzeSEO(lead: Lead): {
    seoScore: number;
    hasSchemaMarkup: boolean;
  } {
    const hasWebsite = lead.website_exists ?? !!lead.website;

    if (!hasWebsite) {
      return { seoScore: 5, hasSchemaMarkup: false };
    }

    // Use pre-computed SEO score if available
    let seoScore = lead.seo_score ?? 0;
    const hasSchemaMarkup = lead.has_schema_markup ?? false;

    if (seoScore === 0) {
      // Estimate from available signals
      seoScore = 20; // base
      if (hasSchemaMarkup) seoScore += 25;
      if (lead.has_analytics) seoScore += 10;
      if (lead.mobile_responsive) seoScore += 15;
      if (lead.google_business_optimized) seoScore += 15;
      if (lead.website && lead.website.includes("https")) seoScore += 10;
      // Penalize for broken links
      seoScore -= (lead.broken_links_count ?? 0) * 3;
      seoScore = Math.max(0, Math.min(100, seoScore));
    }

    return { seoScore, hasSchemaMarkup };
  }

  /**
   * Analyze accessibility signals.
   */
  analyzeAccessibility(lead: Lead): number {
    if (!(lead.website_exists ?? !!lead.website)) return 0;

    let score = lead.accessibility_score ?? 0;
    if (score === 0) {
      score = 25; // base
      if (lead.mobile_responsive) score += 20;
      if (lead.has_schema_markup) score += 15;
      if (lead.has_analytics) score += 5;
      // More recent sites tend to be more accessible
      if ((lead.website_age_days ?? 9999) < 1095) score += 15;
      score = Math.max(0, Math.min(100, score));
    }

    return score;
  }

  /**
   * Analyze security signals.
   */
  analyzeSecurity(lead: Lead): number {
    if (!(lead.website_exists ?? !!lead.website)) return 0;

    let score = lead.security_score ?? 0;
    if (score === 0) {
      score = 30; // base
      if (lead.website && lead.website.includes("https")) score += 30;
      if ((lead.website_age_days ?? 9999) < 1095) score += 15; // newer = more likely to have modern headers
      if (lead.has_analytics) score += 10;
      score = Math.max(0, Math.min(100, score));
    }

    return score;
  }

  /**
   * Analyze social presence and activity from lead signals.
   */
  analyzeSocial(lead: Lead): {
    socialActivityScore: number;
    reviewQualityScore: number;
    googleBusinessOptimized: boolean;
  } {
    let socialActivity = lead.social_activity_score ?? 0;
    if (socialActivity === 0) {
      socialActivity = 10; // base
      if (lead.facebook_url) socialActivity += 15;
      if (lead.yelp_url) socialActivity += 10;
      if (lead.google_business_url) socialActivity += 15;
      if (lead.social_profiles) {
        const profileCount = Object.keys(lead.social_profiles).length;
        socialActivity += profileCount * 8;
      }
      // Review velocity indicates social presence
      if ((lead.reviews_count ?? 0) > 100) socialActivity += 20;
      else if ((lead.reviews_count ?? 0) > 50) socialActivity += 10;
      socialActivity = Math.max(0, Math.min(100, socialActivity));
    }

    // Review quality based on rating + count
    let reviewQuality = lead.review_quality_score ?? 0;
    if (reviewQuality === 0) {
      const rating = lead.reviews_rating ?? 0;
      const count = lead.reviews_count ?? 0;
      reviewQuality = Math.round(rating * 20); // 5.0 = 100, 4.0 = 80
      if (count < 10) reviewQuality = Math.round(reviewQuality * 0.5); // Few reviews = less reliable
      else if (count < 30) reviewQuality = Math.round(reviewQuality * 0.75);
      reviewQuality = Math.max(0, Math.min(100, reviewQuality));
    }

    const googleBusinessOptimized = lead.google_business_optimized ?? false;

    return { socialActivityScore: socialActivity, reviewQualityScore: reviewQuality, googleBusinessOptimized };
  }

  /**
   * Compute the overall opportunity score (0-100).
   * Higher = more opportunity for us to sell services.
   * No website = highest opportunity. Poor SEO/accessibility/analytics all contribute.
   */
  computeOpportunityScore(lead: Lead): number {
    const hasWebsite = lead.website_exists ?? !!lead.website;
    let score = 0;

    // No website = massive opportunity
    if (!hasWebsite) {
      score += 50;
    }

    const seo = this.analyzeSEO(lead);
    if (seo.seoScore < 40) score += 20;
    else if (seo.seoScore < 60) score += 10;

    const accessibility = this.analyzeAccessibility(lead);
    if (accessibility < 30) score += 10;
    else if (accessibility < 50) score += 5;

    const website = this.analyzeWebsite(lead);
    if (!website.hasAnalytics) score += 10;

    const social = this.analyzeSocial(lead);
    if (social.reviewQualityScore < 50) score += 10;

    // Bonus for old websites (outdated tech)
    if (hasWebsite && (lead.website_age_days ?? 0) > 2190) score += 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Estimate monthly lost revenue based on industry averages
   * and the opportunity score.
   */
  estimateLostRevenue(lead: Lead, industry?: IndustryData): number {
    const ind = industry ?? matchIndustry(lead.industry, lead.business_description);
    const oppScore = this.computeOpportunityScore(lead);
    const hasWebsite = lead.website_exists ?? !!lead.website;

    // Base: what % of online leads are they likely missing?
    let lostRate: number;
    if (!hasWebsite) {
      lostRate = 0.80; // 80% of online leads lost without a website
    } else if (oppScore > 80) {
      lostRate = 0.60;
    } else if (oppScore > 60) {
      lostRate = 0.40;
    } else if (oppScore > 40) {
      lostRate = 0.25;
    } else if (oppScore > 20) {
      lostRate = 0.15;
    } else {
      lostRate = 0.05;
    }

    // Monthly online leads
    const monthlyOnlineLeads = ind.avgMonthlyLeads * ind.onlineLeadPct;
    const lostLeads = Math.round(monthlyOnlineLeads * lostRate);
    const lostRevenue = lostLeads * ind.avgTicketSize;

    return Math.round(lostRevenue);
  }

  /**
   * Compute a growth score (0-100) based on industry trends,
   * years in business, and review velocity.
   */
  computeGrowthScore(lead: Lead, industry?: IndustryData): number {
    const ind = industry ?? matchIndustry(lead.industry, lead.business_description);
    let score = 50; // neutral base

    // Industry growth contributes
    score += ind.growthRate * 400; // 5% growth = +20

    // Years in business: newer businesses grow faster
    const years = lead.years_in_business ?? 0;
    if (years < 3) score += 15;
    else if (years < 7) score += 10;
    else if (years < 15) score += 5;
    else score -= 5; // mature businesses grow slower

    // Review velocity indicates recent activity
    const reviewCount = lead.reviews_count ?? 0;
    if (reviewCount > 200) score += 10;
    else if (reviewCount > 100) score += 5;

    // Higher ratings = more growth potential
    const rating = lead.reviews_rating ?? 0;
    if (rating >= 4.5) score += 8;
    else if (rating >= 4.0) score += 4;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Compute buying intent score (0-100).
   * How likely is this business to buy website/digital services?
   */
  computeBuyingIntent(lead: Lead): number {
    const hasWebsite = lead.website_exists ?? !!lead.website;
    let score = 0;

    // No website = strongest intent
    if (!hasWebsite) {
      score += 40;
    }

    // Old/broken website = high intent
    const websiteAge = lead.website_age_days ?? 0;
    if (hasWebsite && websiteAge > 2190) {
      score += 20;
    } else if (hasWebsite && websiteAge > 1095) {
      score += 10;
    }

    // Low ratings drive urgency
    const rating = lead.reviews_rating ?? 0;
    if (rating < 3.5) score += 20;
    else if (rating < 4.0) score += 12;
    else if (rating < 4.5) score += 5;

    // Competitor activity proxy: businesses with reviews but no website
    // are losing to competitors
    if (!hasWebsite && (lead.reviews_count ?? 0) > 50) score += 10;

    // Industry seasonality creates urgency at peak times
    const ind = matchIndustry(lead.industry, lead.business_description);
    if (ind.seasonality > 0.5) score += 10;

    // Google Business Profile not optimized = they care but aren't doing it right
    if (!lead.google_business_optimized && lead.google_business_url) score += 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Compute the overall priority score (0-100).
   * Composite of opportunity, buying intent, and revenue potential.
   */
  computePriorityScore(lead: Lead, industry?: IndustryData): number {
    const ind = industry ?? matchIndustry(lead.industry, lead.business_description);
    const opportunity = this.computeOpportunityScore(lead);
    const buyingIntent = this.computeBuyingIntent(lead);

    // Revenue potential normalized to 0-100
    const maxRev = 150000; // cap at ~$150k/mo
    const revenueNormalized = Math.min(100, (ind.avgMonthlyRevenue / maxRev) * 100);

    // Weighted composite
    return Math.round(opportunity * 0.4 + buyingIntent * 0.3 + revenueNormalized * 0.3);
  }

  /**
   * Run full analysis on a lead and return complete LeadAnalysis.
   */
  analyze(lead: Lead): LeadAnalysis {
    const industry = matchIndustry(lead.industry, lead.business_description);
    const website = this.analyzeWebsite(lead);
    const seo = this.analyzeSEO(lead);
    const accessibility = this.analyzeAccessibility(lead);
    const security = this.analyzeSecurity(lead);
    const social = this.analyzeSocial(lead);
    const opportunity = this.computeOpportunityScore(lead);
    const lostRevenue = this.estimateLostRevenue(lead, industry);
    const growth = this.computeGrowthScore(lead, industry);
    const buyingIntent = this.computeBuyingIntent(lead);
    const priority = this.computePriorityScore(lead, industry);

    return {
      website_speed_score: website.speedScore,
      accessibility_score: accessibility,
      seo_score: seo.seoScore,
      security_score: security,
      mobile_responsive: website.mobileResponsive,
      broken_links_count: website.brokenLinksCount,
      has_schema_markup: seo.hasSchemaMarkup,
      has_analytics: website.hasAnalytics,
      google_business_optimized: social.googleBusinessOptimized,
      social_activity_score: social.socialActivityScore,
      review_quality_score: social.reviewQualityScore,
      opportunity_score: opportunity,
      estimated_lost_revenue: lostRevenue,
      growth_score: growth,
      buying_intent_score: buyingIntent,
      overall_priority_score: priority,
    };
  }

  /**
   * Run analysis on multiple leads.
   */
  analyzeAll(leads: Lead[]): { leadId: string; analysis: LeadAnalysis }[] {
    return leads.map((lead) => ({
      leadId: lead.id,
      analysis: this.analyze(lead),
    }));
  }
}

/** Default singleton instance. */
export const analyzer = new OpportunityAnalyzer();

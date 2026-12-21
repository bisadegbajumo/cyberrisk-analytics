"""Question wording and supporting evidence for the twelve self-reported controls."""
from typing import NamedTuple, Literal

from pydantic import Field

from .rules import Control, Stage
from .schemas import Input, Notes


class Question(NamedTuple):
    name: str
    question: str
    evidence: str
    action: str


CONTROLS: dict[Control, Question] = {
    "mfa": Question(
        "Multi-factor authentication",
        "Is MFA enforced for remote access, cloud applications and privileged accounts?",
        "Which accounts are exempt according to the identity policy export?",
        "Extend MFA to uncovered accounts and review exceptions."),
    "pam": Question(
        "Privileged access management",
        "Are admin accounts separate from everyday accounts and reviewed regularly?",
        "When was the last privileged access review and who approved it?",
        "Separate admin accounts and schedule access reviews."),
    "edr": Question(
        "Endpoint detection and response",
        "Does monitored EDR cover workstations and servers?",
        "What share of devices report to the EDR console and who reviews alerts?",
        "Extend monitored EDR to uncovered devices and assign alert owners."),
    "patching": Question(
        "Patch management",
        "Are critical updates installed within a defined deadline?",
        "What deadline applies and how many critical patches were overdue at the last review?",
        "Set patch deadlines and track overdue updates."),
    "vulnerability": Question(
        "Vulnerability management",
        "Are findings routinely reviewed, assigned to owners and checked after remediation?",
        "Which tracking report shows outstanding findings and closure checks?",
        "Assign owners to findings and verify remediation."),
    "email": Question(
        "Email security",
        "Are inbound messages checked for impersonation and malicious links or attachments?",
        "Which domains and mailboxes are covered by the current filtering policy?",
        "Apply email filtering and impersonation checks across all mailboxes."),
    "segmentation": Question(
        "Network segmentation",
        "Is access between user networks, critical systems and backups restricted?",
        "When were the access boundaries last reviewed?",
        "Restrict access between network zones and review exceptions."),
    "backups": Question(
        "Offline or immutable backups",
        "Is a current copy of all critical data kept offline or protected against alteration?",
        "Which systems are covered and how long are protected copies retained?",
        "Maintain protected backup copies for all critical systems."),
    "training": Question(
        "Employee cybersecurity training",
        "Do staff complete security training at onboarding and at regular intervals?",
        "What completion rate appears in the latest training register?",
        "Schedule refresher training and follow up on incomplete courses."),
    "response": Question(
        "Incident response planning",
        "Has a documented plan with named responders and escalation steps been exercised?",
        "When was the last exercise and which actions remain open?",
        "Exercise the incident response plan and track outstanding actions."),
    "recovery": Question(
        "Business continuity and disaster recovery",
        "Have continuity procedures and restoration of critical services been tested?",
        "What recovery times were achieved in the most recent restoration exercise?",
        "Test workarounds and restoration against recovery objectives."),
    "third_party": Question(
        "Third-party risk management",
        "Are critical suppliers assessed at onboarding and reviewed regularly?",
        "Which critical suppliers appear in the latest review register?",
        "Review critical suppliers and track overdue assessments."),
}


class Answers(Input):
    mfa: Stage = "Unknown"
    pam: Stage = "Unknown"
    edr: Stage = "Unknown"
    patching: Stage = "Unknown"
    vulnerability: Stage = "Unknown"
    email: Stage = "Unknown"
    segmentation: Stage = "Unknown"
    backups: Stage = "Unknown"
    training: Stage = "Unknown"
    response: Stage = "Unknown"
    recovery: Stage = "Unknown"
    third_party: Stage = "Unknown"
    unresolved: Literal["Yes", "No", "Unknown"] = "Unknown"


class Draft(Input):
    answers: Answers
    evidence: dict[Control, Notes] = Field(default_factory=dict)

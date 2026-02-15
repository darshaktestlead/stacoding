Feature: TfL Journey Planner widget (UI)

  @ui
  Scenario: Plan a valid journey from Leicester Square Underground Station to Covent Garden Underground Station
    Given I open TfL Journey Planner
    When I select "Leicester Square Underground Station" as the From location from suggestions
    And I select "Covent Garden Underground Station" as the To location from suggestions
    And I click Plan my journey
    Then I should see journey results
    And I should see walking time and cycling time

  @ui
  Scenario: Edit preferences to least walking and validate the updated journey time
    Given I have planned a valid journey from "Leicester Square Underground Station" to "Covent Garden Underground Station"
    When I edit preferences to choose least walking and update the journey
    Then I should see updated journey results
    And the journey duration should be displayed

  @ui
  Scenario: View details and verify complete access information at Covent Garden Underground Station
    Given I have planned a valid journey from "Leicester Square Underground Station" to "Covent Garden Underground Station"
    When I view journey details
    Then I should see access information for "Covent Garden Underground Station"

  @ui
  Scenario: Invalid journey should not provide results
    Given I open TfL Journey Planner
    When I enter invalid locations and try to plan a journey
    Then I should see an error message and no results

  @ui
  Scenario: No locations entered should prevent planning a journey
    Given I open TfL Journey Planner
    When I click Plan my journey without entering locations
    Then I should see validation errors for missing locations

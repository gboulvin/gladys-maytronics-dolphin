# Maytronics Dolphin

Control your Maytronics Dolphin pool robot (MyDolphin Plus app) from Gladys. Access: **cloud**: the integration talks to the Maytronics online service, there is no local connection.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Maytronics Dolphin** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Email** and **Password** of your MyDolphin Plus account;
- **Default cleaning mode**, used when the robot is switched on from Gladys;
- **Refresh interval**, in seconds (one minute minimum).

Save: the integration signs in, finds your robot and shows the connection status. The **Test the connection** button repeats this and tells what is wrong.

**Accounts with a one-time code.** The MyDolphin Plus app may sign in with a one-time code (OTP) instead of a password. Gladys needs a password: create the account password as explained in the [community integration for Home Assistant](https://github.com/sh00t2kill/dolphin-robot#readme), then use it here.

## Usage

Go to **Integrations → Maytronics Dolphin → Devices** and add the robot. It has these features:

- **Cleaning**: switch on to start a cycle in the default mode, off to stop;
- **Time left** in minutes while it cleans;
- **Error code** (0 when everything is fine);
- **LED**: the robot light;
- **Wi-Fi signal**.

## Scenes and dashboards

**Triggers** (scene starters): _Robot state changed_ (filter on the new state), _Cleaning finished_, _Robot error_ (with the error code).

**Actions**: _Start a cleaning cycle_ (regular, fast, floor only, water line, ultra), _Stop the robot_, _Bring the robot to the edge_ (pick-up), _Refresh the robot status_ (returns the state and minutes left).

**Widget** _Pool robot_: state, mode, error code and time left, with Start, Stop and Pick-up buttons.

## Limits

- The state is read by polling: it can be a few minutes late (see the refresh interval).
- The Maytronics cloud protocol is not public: it follows the one reverse-engineered by the community. Maytronics can change it at any time.
- One robot per account.
- Works worldwide, wherever the MyDolphin Plus app works.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-maytronics-dolphin/issues). Never post your password or logs containing it.
